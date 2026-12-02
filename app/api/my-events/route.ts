import { env } from 'cloudflare:workers';

export async function POST(request: Request) {
  try {
    const { identities } = await request.json() as {identities?: unknown};
    if (!Array.isArray(identities) || identities.length > 100 || identities.some(id=>typeof id!=='string'||!id||id.length>80)) return Response.json({error:'참여 정보를 확인해주세요.'},{status:400});
    const ids = [...new Set(identities)] as string[];
    if(!ids.length)return Response.json({events:[]});
    const marks=ids.map(()=>'?').join(',');
    const rows=await env.DB.prepare(`SELECT e.code, e.name, e.admin_participant_id AS adminId, p.participant_id AS participantId, p.nickname, p.color FROM events e JOIN event_participants p ON p.event_id=e.id WHERE p.participant_id IN (${marks}) ORDER BY e.id DESC`).bind(...ids).all();
    const events=new Map<string,unknown>();
    for(const row of rows.results as {code:string;name:string;adminId:string;participantId:string;nickname:string;color:string}[]) {
      const role=ids.includes(row.adminId)?'host':'guest';
      if(!events.has(row.code)||row.participantId===row.adminId)events.set(row.code,{code:row.code,name:row.name,participantId:row.participantId,nickname:row.nickname,color:row.color,role});
    }
    return Response.json({events:[...events.values()]},{headers:{'cache-control':'no-store'}});
  } catch { return Response.json({error:'내 일정을 불러오지 못했어요.'},{status:500}); }
}
