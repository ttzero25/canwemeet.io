import { Clock3 } from 'lucide-react';

type Person = {id:string;nickname:string;color:string};
type Entry = {participantId:string;date:string;status:string;start:string|null;end:string|null};
export default function DaySummary({date,participants,entries,inputMode="unavailable"}:{inputMode?:"possible"|"unavailable";date:string;participants:Person[];entries:Entry[]}) {
  const groups=participants.map(p=>({p,rows:entries.filter(e=>e.participantId===p.id&&e.date===date&&e.status===inputMode)})).filter(g=>g.rows.length);
  return <div className="mt-5"><div className="mb-3 flex items-center justify-between"><h4 className="font-bold">{inputMode==="possible"?"이 날 가능한 사람":"이 날 안 되는 사람"}</h4><span className="text-sm text-neutral-500">{groups.length}명</span></div>
    {groups.length ? <div className="max-h-[42vh] divide-y divide-neutral-100 overflow-auto">{groups.map(({p,rows})=><div key={p.id} className="flex items-start gap-3 py-4"><span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{background:p.color}}/><div className="min-w-0 flex-1"><p className="break-words text-base font-bold">{p.nickname}</p><div className="mt-2 flex flex-wrap gap-2">{rows.some(r=>!r.start)?<span className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white">하루 종일 {inputMode==="possible"?"가능":"불가"}</span>:rows.map((r,i)=><span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-sm text-neutral-700"><Clock3 size={14}/>{r.start}–{r.end}</span>)}</div></div></div>)}</div> : <p className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-500">등록된 일정이 없어요.</p>}
  </div>;
}
