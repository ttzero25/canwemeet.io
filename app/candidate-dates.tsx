"use client";
import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { meetingCandidates, type BusyEntry } from '../lib/meeting-candidates';
import { holidayName } from '../lib/korean-holidays';

const seoulToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());

export default function CandidateDates({participants,entries,onSelect,inputMode="unavailable"}:{inputMode?:"possible"|"unavailable";participants:{id:string;nickname:string}[];entries:BusyEntry[];onSelect:(date:string)=>void}) {
  const [startMonth,setStartMonth]=useState(()=>{const [year,month]=seoulToday().split('-').map(Number);return {year,month}});
  const [expanded,setExpanded]=useState(false);
  const today=seoulToday();
  const periods=Array.from({length:3},(_,index)=>{const date=new Date(Date.UTC(startMonth.year,startMonth.month-1+index,1));return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1}});
  const shiftPeriod=(months:number)=>{const date=new Date(Date.UTC(startMonth.year,startMonth.month-1+months,1));setStartMonth({year:date.getUTCFullYear(),month:date.getUTCMonth()+1});setExpanded(false)};
  const reported=participants.filter(p=>entries.some(e=>e.participantId===p.id&&periods.some(period=>e.date.startsWith(`${period.year}-${String(period.month).padStart(2,'0')}`))));
  const requiredResponses=Math.ceil(participants.length/2);
  const enoughResponses=requiredResponses>0&&reported.length>=requiredResponses;
  const candidates=enoughResponses?meetingCandidates(periods,reported.map(p=>p.id),entries,today,inputMode):[];
  const firstPeriod=periods[0];const lastPeriod=periods[periods.length-1];
  return <section className="rounded-2xl border border-[#e4e4e4] bg-white p-5"><h2 className="flex items-center gap-2 font-extrabold"><CalendarDays size={18}/> 이 날은 어때요?</h2>
    <div className="mt-3 flex items-center justify-between"><button aria-label="이전 3개월 후보" onClick={()=>shiftPeriod(-3)} className="rounded-lg border px-2 py-1 text-sm">이전</button><strong className="text-center text-sm">{firstPeriod.year}년 {firstPeriod.month}월<br/>{lastPeriod.year}년 {lastPeriod.month}월까지</strong><button aria-label="다음 3개월 후보" onClick={()=>shiftPeriod(3)} className="rounded-lg border px-2 py-1 text-sm">다음</button></div>
    <p className="mt-3 text-sm leading-5 text-[#666]">{inputMode==="possible"?"응답한 참여자들의 공통 가능 시간이에요.":"응답한 참여자들의 불가 일정을 제외한 후보예요."}<br/>09:00–22:00 중 최소 1시간 · 한국 시간</p>
    <p className="mt-2 text-sm text-[#666]">현재 {participants.length}명 중 최소 {requiredResponses}명이 응답하면 후보를 만들어요. 지금까지 {reported.length}명이 입력했어요.</p>
    {!enoughResponses ? <p className="mt-4 rounded-xl bg-[#f5f5f5] p-3 text-sm">후보를 만들려면 이 3개월 일정에 {requiredResponses-reported.length}명의 응답이 더 필요해요.</p> : <>
      <div className="mt-4 max-h-[420px] space-y-4 overflow-auto">{periods.map(period=>{const prefix=`${period.year}-${String(period.month).padStart(2,'0')}`;const items=candidates.filter(c=>c.date.startsWith(prefix));return <div key={prefix}><h3 className="mb-2 text-sm font-bold">{period.year}년 {period.month}월 · {items.length}일 후보</h3>{items.length?items.slice(0,expanded?undefined:3).map(c=>{const d=new Date(`${c.date}T12:00:00`);const holiday=holidayName(c.date);return <button key={c.date} onClick={()=>onSelect(c.date)} className="mb-2 block w-full rounded-xl border border-[#e7e7e7] p-3 text-left hover:bg-[#f6f6f6]"><span className={`block text-sm font-bold ${holiday||d.getDay()===0?'text-red-600':''}`}>{period.month}월 {d.getDate()}일 ({'일월화수목금토'[d.getDay()]}){holiday&&` · ${holiday}`}</span><span className="mt-1 block text-sm text-[#555]">{c.windows.map(w=>`${w.start}–${w.end}`).join(' / ')}</span></button>}):<p className="text-sm text-[#777]">등록된 일정 기준 겹치지 않는 시간이 없어요.</p>}</div>})}</div>
      {candidates.length>9&&<button onClick={()=>setExpanded(!expanded)} className="mt-2 w-full rounded-lg bg-[#f4f4f4] p-2 text-sm font-bold">{expanded?'간략히 보기':'전체 후보일 보기'}</button>}
    </>}<p className="mt-3 text-xs text-[#777]">화면을 열어두면 15초마다 일정과 함께 갱신돼요.</p>
  </section>;
}
