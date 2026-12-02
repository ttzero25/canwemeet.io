import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";
const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];
const validDate = /^\d{4}-\d{2}-\d{2}$/;
const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function GET() {
  try {
    const participants = await env.DB.prepare("SELECT id, nickname, color, updated_at AS updatedAt FROM participants ORDER BY updated_at").all();
    const entries = await env.DB.prepare("SELECT participant_id AS participantId, date, status, start_time AS start, end_time AS end FROM availability ORDER BY date, start_time").all();
    return Response.json({ participants: participants.results, entries: entries.results }, { headers: { "cache-control": "no-store" } });
  } catch { return Response.json({ error: "일정 저장소를 준비하는 중이에요. 잠시 후 다시 시도해주세요." }, { status: 503 }); }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { action?: "profile" | "unavailable" | "clear"; participantId?: string; nickname?: string; color?: string; dates?: string[]; allDay?: boolean; ranges?: { start?: string; end?: string }[] };
    const participantId = body.participantId?.trim() ?? ""; const nickname = body.nickname?.trim() ?? ""; const color = body.color ?? "";
    if (!participantId || participantId.length > 80 || !nickname || nickname.length > 20 || !COLORS.includes(color)) return Response.json({ error: "이름과 색상을 확인해주세요." }, { status: 400 });
    const owner = await env.DB.prepare("SELECT id FROM participants WHERE color = ? AND id != ?").bind(color, participantId).first();
    if (owner) return Response.json({ error: "방금 다른 참여자가 선택한 색이에요. 다른 색을 골라주세요." }, { status: 409 });
    const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM participants WHERE id != ?").bind(participantId).first<{ count: number }>();
    if ((count?.count ?? 0) >= 20) return Response.json({ error: "참여 인원 20명이 모두 찼어요." }, { status: 409 });
    await env.DB.prepare("INSERT INTO participants (id, nickname, color, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET nickname = excluded.nickname, color = excluded.color, updated_at = CURRENT_TIMESTAMP").bind(participantId, nickname, color).run();
    if (body.action === "profile") return Response.json({ ok: true });

    const dates = [...new Set(body.dates ?? [])];
    if (!dates.length || dates.length > 60 || dates.some(d => !validDate.test(d))) return Response.json({ error: "날짜는 한 번에 최대 60일까지 선택할 수 있어요." }, { status: 400 });
    const statements = dates.map(date => env.DB.prepare("DELETE FROM availability WHERE participant_id = ? AND date = ?").bind(participantId, date));
    if (body.action === "clear") { await env.DB.batch(statements); return Response.json({ ok: true, dates: dates.length }); }
    if (body.action !== "unavailable") return Response.json({ error: "요청 내용을 확인해주세요." }, { status: 400 });

    const ranges = body.allDay ? [] : (body.ranges ?? []);
    if (!body.allDay && (!ranges.length || ranges.length > 8 || ranges.some(r => !validTime.test(r.start ?? "") || !validTime.test(r.end ?? "") || r.start! >= r.end!))) return Response.json({ error: "안 되는 시간의 시작과 종료를 확인해주세요." }, { status: 400 });
    for (const date of dates) {
      if (body.allDay) statements.push(env.DB.prepare("INSERT INTO availability (participant_id, date, status, updated_at) VALUES (?, ?, 'unavailable', CURRENT_TIMESTAMP)").bind(participantId, date));
      else for (const range of ranges) statements.push(env.DB.prepare("INSERT INTO availability (participant_id, date, status, start_time, end_time, updated_at) VALUES (?, ?, 'unavailable', ?, ?, CURRENT_TIMESTAMP)").bind(participantId, date, range.start, range.end));
    }
    await env.DB.batch(statements);
    return Response.json({ ok: true, dates: dates.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("UNIQUE constraint failed: participants.color")) return Response.json({ error: "이미 선택된 색이에요. 다른 색을 골라주세요." }, { status: 409 });
    return Response.json({ error: "저장하지 못했어요. 잠시 후 다시 시도해주세요." }, { status: 500 });
  }
}
