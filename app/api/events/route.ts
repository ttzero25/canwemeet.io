import { env } from "cloudflare:workers";

const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];

export async function POST(request: Request) {
  try {
    const body = await request.json() as { inputMode?: string; maxParticipants?: number; name?: string; participantId?: string; nickname?: string; color?: string };
    const name = body.name?.trim() ?? ""; const participantId = body.participantId?.trim() ?? ""; const nickname = body.nickname?.trim() ?? ""; const color = body.color ?? "";
    if (!name || name.length > 50 || !participantId || participantId.length > 80 || !nickname || nickname.length > 20 || !COLORS.includes(color)) return Response.json({ error: "약속 이름과 이름 / 닉네임, 색상을 확인해주세요." }, { status: 400 });
    const inputMode = body.inputMode ?? "unavailable";
    if (!["possible", "unavailable"].includes(inputMode)) return Response.json({error:"입력 방식을 선택해주세요."},{status:400});
    const maxParticipants=Number(body.maxParticipants??20);
    if(!Number.isInteger(maxParticipants)||maxParticipants<1||maxParticipants>20)return Response.json({error:"최대 참여자 수는 1~20명으로 설정해주세요."},{status:400});
    const code = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    const eventResult = await env.DB.prepare("INSERT INTO events (code, name, admin_participant_id, input_mode, max_participants, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP) RETURNING id").bind(code, name, participantId, inputMode, maxParticipants).first<{ id: number }>();
    if (!eventResult) throw new Error("event creation failed");
    await env.DB.prepare("INSERT INTO event_participants (event_id, participant_id, nickname, color, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)").bind(eventResult.id, participantId, nickname, color).run();
    return Response.json({ code, name }, { status: 201 });
  } catch { return Response.json({ error: "약속 캘린더를 만들지 못했어요." }, { status: 500 }); }
}
