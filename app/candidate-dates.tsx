"use client";
import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { meetingCandidates, type BusyEntry } from '../lib/meeting-candidates';
import { holidayName } from '../lib/korean-holidays';

export default function CandidateDates({participants,entries,onSelect,inputMode="unavailable"}:{inputMode?:"possible"|"unavailable";participants:{id:string;nickname:string}[];entries:BusyEntry[];onSelect:(date:string)=>void}) {
  const [year,setYear]=useState(()=>{const d=new Date();return d.getFullYear()+(d.getMonth()>1?1:0)});
  const [expanded,setExpanded]=useState(false);
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const candidates=useMemo(()=>meetingCandidates(year,participants.map(p=>p.id),entries,today,inputMode),[year,participants,entries,today,inputMode]);
  const periods=[{year:year-1,month:12},{year,month:1},{year,month:2}];
  const reported=participants.filter(p=>entries.some(e=>e.participantId===p.id&&periods.some(period=>e.date.startsWith(`${period.year}-${String(period.month).padStart(2,'0')}`))));
  return <section className="rounded-2xl border border-[#e4e4e4] bg-white p-5"><h2 className="flex items-center gap-2 font-extrabold"><CalendarDays size={18}/> 이 날은 어때요?</h2>
    <div className="mt-3 flex items-center justify-between"><button aria-label="이전 시즌 후보" onClick={()=>setYear(year-1)} className="rounded-lg border px-2 py-1 text-sm">이전</button><strong className="text-center text-sm">{year-1}년 12월<br/>{year}년 1–2월</strong><button aria-label="다음 시즌 후보" onClick={()=>setYear(year+1)} className="rounded-lg border px-2 py-1 text-sm">다음</button></div>
    <p className="mt-3 text-sm leading-5 text-[#666]">{inputMode==="possible"?"모든 참여자가 가능하다고 입력한 공통 시간이에요.":"등록된 불가 일정을 제외한 후보예요."}<br/>09:00–22:00 중 최소 1시간 · 한국 시간</p>
    <p className="mt-2 text-sm text-[#666]">{participants.length}명 중 {reported.length}명이 이 기간의 일정을 입력했어요. {inputMode==="possible"?"미입력자는 가능으로 계산하지 않아요.":"미입력 일정은 확인이 필요해요."}</p>
    {!reported.length ? <p className="mt-4 rounded-xl bg-[#f5f5f5] p-3 text-sm">12월–2월 일정이 등록되면 후보일이 나타나요.</p> : <>
      <div className="mt-4 max-h-[420px] space-y-4 overflow-auto">{periods.map(period=>{const prefix=`${period.year}-${String(period.month).padStart(2,'0')}`;const items=candidates.filter(c=>c.date.startsWith(prefix));return <div key={prefix}><h3 className="mb-2 text-sm font-bold">{period.year}년 {period.month}월 · {items.length}일 후보</h3>{items.length?items.slice(0,expanded?undefined:3).map(c=>{const d=new Date(`${c.date}T12:00:00`);const holiday=holidayName(c.date);return <button key={c.date} onClick={()=>onSelect(c.date)} className="mb-2 block w-full rounded-xl border border-[#e7e7e7] p-3 text-left hover:bg-[#f6f6f6]"><span className={`block text-sm font-bold ${holiday||d.getDay()===0?'text-red-600':''}`}>{period.month}월 {d.getDate()}일 ({'일월화수목금토'[d.getDay()]}){holiday&&` · ${holiday}`}</span><span className="mt-1 block text-sm text-[#555]">{c.windows.map(w=>`${w.start}–${w.end}`).join(' / ')}</span></button>}):<p className="text-sm text-[#777]">등록된 일정 기준 겹치지 않는 시간이 없어요.</p>}</div>})}</div>
      {candidates.length>9&&<button onClick={()=>setExpanded(!expanded)} className="mt-2 w-full rounded-lg bg-[#f4f4f4] p-2 text-sm font-bold">{expanded?'간략히 보기':'전체 후보일 보기'}</button>}
    </>}<p className="mt-3 text-xs text-[#777]">화면을 열어두면 15초마다 일정과 함께 갱신돼요.</p>
  </section>;
}
