import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await env.DB.prepare("SELECT m.id, m.participant_id AS participantId, p.nickname, p.color, m.content, m.created_at AS createdAt FROM memos m JOIN participants p ON p.id = m.participant_id ORDER BY m.id DESC LIMIT 50").all();
    return Response.json({ memos: rows.results }, { headers: { "cache-control": "no-store" } });
  } catch { return Response.json({ error: "메모를 불러오지 못했어요." }, { status: 503 }); }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { participantId?: string; content?: string };
    const participantId = body.participantId?.trim() ?? ""; const content = body.content?.trim() ?? "";
    if (!participantId || !content || content.length > 300) return Response.json({ error: "메모는 1~300자로 입력해주세요." }, { status: 400 });
    const participant = await env.DB.prepare("SELECT id FROM participants WHERE id = ?").bind(participantId).first();
    if (!participant) return Response.json({ error: "먼저 이름과 색상을 등록해주세요." }, { status: 403 });
    await env.DB.prepare("INSERT INTO memos (participant_id, content, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)").bind(participantId, content).run();
    return Response.json({ ok: true }, { status: 201 });
  } catch { return Response.json({ error: "메모를 저장하지 못했어요." }, { status: 500 }); }
}
