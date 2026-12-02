import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";
const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];
const validDate = /^\d{4}-\d{2}-\d{2}$/; const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

async function getEvent(code: string) { return env.DB.prepare("SELECT id, code, name, input_mode AS inputMode, admin_participant_id AS adminParticipantId, max_participants AS maxParticipants FROM events WHERE code = ?").bind(code).first<{ id: number; code: string; name: string; adminParticipantId: string; inputMode: "possible" | "unavailable"; maxParticipants: number }>(); }

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params; const event = await getEvent(code); if (!event) return Response.json({ error: "존재하지 않는 초대 링크예요." }, { status: 404 });
    const [participants, entries, memos] = await Promise.all([
      env.DB.prepare("SELECT participant_id AS id, nickname, color, updated_at AS updatedAt FROM event_participants WHERE event_id = ? ORDER BY id").bind(event.id).all(),
      env.DB.prepare("SELECT participant_id AS participantId, date, 'unavailable' AS status, start_time AS start, end_time AS end FROM event_availability WHERE event_id = ? ORDER BY date, start_time").bind(event.id).all(),
      env.DB.prepare("SELECT m.id, m.participant_id AS participantId, p.nickname, p.color, m.content, m.created_at AS createdAt FROM event_memos m JOIN event_participants p ON p.event_id = m.event_id AND p.participant_id = m.participant_id WHERE m.event_id = ? ORDER BY m.id DESC LIMIT 50").bind(event.id).all(),
    ]);
    return Response.json({ event: { code: event.code, name: event.name, adminParticipantId: event.adminParticipantId, inputMode: event.inputMode, maxParticipants: event.maxParticipants }, participants: participants.results, entries: entries.results.map(row=>({...row,status:event.inputMode})), memos: memos.results }, { headers: { "cache-control": "no-store" } });
  } catch { return Response.json({ error: "캘린더를 불러오지 못했어요." }, { status: 500 }); }
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params; const event = await getEvent(code); if (!event) return Response.json({ error: "존재하지 않는 초대 링크예요." }, { status: 404 });
    const body = await request.json() as { action?: "join"|"possible"|"unavailable"|"clear"|"memo"|"removeParticipant"|"setMaxParticipants"; participantId?: string; targetParticipantId?: string; maxParticipants?: number; nickname?: string; color?: string; dates?: string[]; allDay?: boolean; ranges?: { start?: string; end?: string }[]; content?: string };
    const participantId = body.participantId?.trim() ?? ""; if (!participantId || participantId.length > 80) return Response.json({ error: "참여자 정보가 올바르지 않아요." }, { status: 400 });
    if (body.action === "join") {
      const nickname = body.nickname?.trim() ?? ""; const color = body.color ?? "";
      if (!nickname || nickname.length > 20 || !COLORS.includes(color)) return Response.json({ error: "이름과 색상을 확인해주세요." }, { status: 400 });
      const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM event_participants WHERE event_id = ? AND participant_id != ?").bind(event.id, participantId).first<{ count: number }>();
      if ((count?.count ?? 0) >= event.maxParticipants) return Response.json({ error: `참여 인원 ${event.maxParticipants}명이 모두 찼어요.` }, { status: 409 });
      const sameNickname = await env.DB.prepare("SELECT participant_id FROM event_participants WHERE event_id = ? AND nickname = ? COLLATE NOCASE AND participant_id != ?").bind(event.id, nickname, participantId).first();
      if (sameNickname) return Response.json({ error: "이미 사용 중인 이름이에요. 다른 이름을 입력해주세요." }, { status: 409 });
      const owner = await env.DB.prepare("SELECT participant_id FROM event_participants WHERE event_id = ? AND color = ? AND participant_id != ?").bind(event.id, color, participantId).first();
      if (owner) return Response.json({ error: "이미 선택된 색이에요. 다른 색을 골라주세요." }, { status: 409 });
      await env.DB.prepare("INSERT INTO event_participants (event_id, participant_id, nickname, color, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(event_id, participant_id) DO UPDATE SET nickname = excluded.nickname, color = excluded.color, updated_at = CURRENT_TIMESTAMP").bind(event.id, participantId, nickname, color).run();
      return Response.json({ ok: true, eventName: event.name });
    }
    const member = await env.DB.prepare("SELECT participant_id FROM event_participants WHERE event_id = ? AND participant_id = ?").bind(event.id, participantId).first();
    if (!member) return Response.json({ error: "먼저 초대 화면에서 참여 정보를 등록해주세요." }, { status: 403 });
    if (body.action === "setMaxParticipants") {
      if (event.adminParticipantId !== participantId) return Response.json({ error: "관리자만 참여 인원 한도를 바꿀 수 있어요." }, { status: 403 });
      const maxParticipants = Number(body.maxParticipants);
      if (!Number.isInteger(maxParticipants) || maxParticipants < 1 || maxParticipants > 50) return Response.json({ error: "최대 참여자 수는 1~50명으로 설정해주세요." }, { status: 400 });
      const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM event_participants WHERE event_id = ?").bind(event.id).first<{ count: number }>();
      if (maxParticipants < (count?.count ?? 0)) return Response.json({ error: `현재 참여자 ${count?.count ?? 0}명보다 작게 설정할 수 없어요.` }, { status: 409 });
      await env.DB.prepare("UPDATE events SET max_participants = ? WHERE id = ?").bind(maxParticipants, event.id).run();
      return Response.json({ ok: true, maxParticipants });
    }
    if (body.action === "removeParticipant") {
      if (event.adminParticipantId !== participantId) return Response.json({ error: "관리자만 참여자를 삭제할 수 있어요." }, { status: 403 });
      const targetParticipantId = body.targetParticipantId?.trim() ?? "";
      if (!targetParticipantId) return Response.json({ error: "삭제할 참여자를 확인해주세요." }, { status: 400 });
      if (targetParticipantId === event.adminParticipantId) return Response.json({ error: "관리자는 삭제할 수 없어요." }, { status: 400 });
      const target = await env.DB.prepare("SELECT participant_id FROM event_participants WHERE event_id = ? AND participant_id = ?").bind(event.id, targetParticipantId).first();
      if (!target) return Response.json({ error: "이미 삭제되었거나 존재하지 않는 참여자예요." }, { status: 404 });
      await env.DB.batch([
        env.DB.prepare("DELETE FROM event_availability WHERE event_id = ? AND participant_id = ?").bind(event.id, targetParticipantId),
        env.DB.prepare("DELETE FROM event_memos WHERE event_id = ? AND participant_id = ?").bind(event.id, targetParticipantId),
        env.DB.prepare("DELETE FROM event_participants WHERE event_id = ? AND participant_id = ?").bind(event.id, targetParticipantId),
      ]);
      return Response.json({ ok: true });
    }
    if (body.action === "memo") { const content = body.content?.trim() ?? ""; if (!content || content.length > 300) return Response.json({ error: "메모는 1~300자로 입력해주세요." }, { status: 400 }); await env.DB.prepare("INSERT INTO event_memos (event_id, participant_id, content, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)").bind(event.id, participantId, content).run(); return Response.json({ ok: true }); }
    const dates = [...new Set(body.dates ?? [])]; if (!dates.length || dates.length > 60 || dates.some(d=>!validDate.test(d))) return Response.json({ error: "날짜는 한 번에 최대 60일까지 선택할 수 있어요." }, { status: 400 });
    const statements = dates.map(date=>env.DB.prepare("DELETE FROM event_availability WHERE event_id = ? AND participant_id = ? AND date = ?").bind(event.id, participantId, date));
    if (body.action === "clear") { await env.DB.batch(statements); return Response.json({ ok: true }); }
    if (body.action !== event.inputMode) return Response.json({ error: "요청 내용을 확인해주세요." }, { status: 400 });
    const ranges = body.allDay ? [] : (body.ranges ?? []); if (!body.allDay && (!ranges.length || ranges.length > 8 || ranges.some(r=>!validTime.test(r.start??"")||!validTime.test(r.end??"")||r.start!>=r.end!))) return Response.json({ error: "시간의 시작과 종료를 확인해주세요." }, { status: 400 });
    for (const date of dates) { if (body.allDay) statements.push(env.DB.prepare("INSERT INTO event_availability (event_id, participant_id, date, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)").bind(event.id, participantId, date)); else for (const range of ranges) statements.push(env.DB.prepare("INSERT INTO event_availability (event_id, participant_id, date, start_time, end_time, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)").bind(event.id, participantId, date, range.start, range.end)); }
    await env.DB.batch(statements); return Response.json({ ok: true, dates: dates.length });
  } catch (error) { const message = error instanceof Error ? error.message : ""; if (message.includes("event_color_unique")) return Response.json({ error: "이미 선택된 색이에요. 다른 색을 골라주세요." }, { status: 409 }); return Response.json({ error: "요청을 처리하지 못했어요." }, { status: 500 }); }
}
