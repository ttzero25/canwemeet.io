"use client";
import { apiFetch, clearWelcome, homeHref } from "../lib/client-navigation";

import DaySummary from "./day-summary";
import CandidateDates from "./candidate-dates";
import { holidayName, HOLIDAY_YEARS } from "../lib/korean-holidays";
import EventMenu from "./event-menu";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, Copy, MessageSquare, Save, Send, Trash2, Users, X } from "lucide-react";

type Range = { start: string; end: string };
type Participant = { id: string; nickname: string; color: string; updatedAt: string };
type Entry = { participantId: string; date: string; status: "possible" | "unavailable"; start: string | null; end: string | null };
type Memo = { id: number; participantId: string; nickname: string; color: string; content: string; createdAt: string };
const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const dateLabel = (date: string) => { const [y,m,d] = date.split("-"); return `${y}. ${Number(m)}. ${Number(d)}.`; };

function datesBetween(start: string, end: string) {
  const result: string[] = [];
  const cursor = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  while (cursor <= last && result.length < 61) { result.push(keyOf(cursor)); cursor.setDate(cursor.getDate() + 1); }
  return result;
}

export default function ScheduleApp({ eventCode }: { eventCode: string }) {
  const [inputMode,setInputMode]=useState<"possible"|"unavailable">("unavailable");
  const modeLabel=inputMode==="possible"?"가능":"불가";
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [token, setToken] = useState("");
  const [nickname, setNickname] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [editingDay, setEditingDay] = useState(false);
  const [allDay, setAllDay] = useState(true);
  const [times, setTimes] = useState<Range[]>([{ start: "14:00", end: "18:00" }]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [memos, setMemos] = useState<Memo[]>([]);
  const [memoText, setMemoText] = useState("");
  const [returning, setReturning] = useState(false);
  const [eventName, setEventName] = useState("");
  const [adminParticipantId, setAdminParticipantId] = useState("");
  const [maxParticipants, setMaxParticipants] = useState(20);
  const [participantLimit, setParticipantLimit] = useState("20");
  const [removingParticipant, setRemovingParticipant] = useState<Participant | null>(null);
  const [phase, setPhase] = useState<"loading" | "onboarding" | "welcome" | "calendar">("loading");
  const [loadError, setLoadError] = useState("");

  const load = async (participantId = token, decidePhase = false) => { const res = await apiFetch(`/api/events/${eventCode}`, { cache: "no-store" }); const data = await res.json(); if (!res.ok) { setLoadError(data.error ?? "초대 링크를 확인해주세요."); setPhase("loading"); setLoading(false); return; } setInputMode(data.event.inputMode??"unavailable"); setEventName(data.event.name); setAdminParticipantId(data.event.adminParticipantId??""); setMaxParticipants(data.event.maxParticipants??20); setParticipantLimit(String(data.event.maxParticipants??20)); setParticipants(data.participants); setEntries(data.entries); setMemos(data.memos); if (decidePhase) { const member = data.participants.find((p: Participant) => p.id === participantId); if (member) { setNickname(member.nickname); setColor(member.color); const showWelcome = new URLSearchParams(location.search).get("welcome") === "1"; if (showWelcome) { setPhase("welcome"); window.setTimeout(() => { clearWelcome(); setPhase("calendar"); }, 1700); } else setPhase("calendar"); } else setPhase("onboarding"); } setLoading(false); };
  useEffect(() => {
    let id = localStorage.getItem(`meet-participant-${eventCode}`) ?? localStorage.getItem("meet-participant-id");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("meet-participant-id", id); }
    setToken(id); setNickname(localStorage.getItem("meet-nickname") ?? ""); setColor(localStorage.getItem("meet-color") ?? COLORS[0]); load(id, true);
    const refresh = window.setInterval(() => load(id, false), 15000); return () => window.clearInterval(refresh);
  }, []);
  const me = participants.find((p) => p.id === token);
  const isAdmin = !!me && adminParticipantId === token;
  useEffect(() => { if (me) { localStorage.setItem(`meet-participant-${eventCode}`,me.id); if (!nickname) setNickname(me.nickname); setColor(me.color); } }, [me]);

  const cells = useMemo(() => { const first = new Date(month.getFullYear(), month.getMonth(), 1); const start = new Date(first); start.setDate(1 - first.getDay()); return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; }); }, [month]);
  const usedColors = new Map(participants.filter(p => p.id !== token).map(p => [p.color, p.nickname]));
  const openDay = (date: string) => { setEditingDay(false); setRangeStart(date); setRangeEnd(date); setAllDay(true); setTimes([{ start: "14:00", end: "18:00" }]); };
  const closeEditor = () => { setRangeStart(null); setRangeEnd(null); };

  const saveProfile = async () => {
    if (!nickname.trim()) { setNotice("닉네임을 입력해주세요."); return; }
    const existing = phase === "onboarding" ? participants.find(p=>p.nickname.trim()===nickname.trim()) : undefined;
    if(existing) { setReturning(true); setToken(existing.id); setColor(existing.color); localStorage.setItem(`meet-participant-${eventCode}`,existing.id); setPhase("welcome"); window.setTimeout(()=>setPhase("calendar"),1700); return; }
    setSaving(true); const res = await apiFetch(`/api/events/${eventCode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "join", participantId: token, nickname: nickname.trim(), color }) }); const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "등록하지 못했어요."); else { localStorage.setItem("meet-nickname", nickname.trim()); localStorage.setItem("meet-color", color); localStorage.setItem(`meet-joined-${eventCode}`,"1"); await load(token, false); if (phase === "onboarding") { setPhase("welcome"); window.setTimeout(()=>setPhase("calendar"),1700); } else setNotice("별명과 색상을 수정했어요."); } setSaving(false);
  };

  useEffect(() => {
    if(phase!=="onboarding" || !nickname.trim())return;
    const existing=participants.find(p=>p.nickname.trim()===nickname.trim());
    if(!existing)return;
    const timer=window.setTimeout(()=>{
      setReturning(true);setToken(existing.id);setColor(existing.color);
      localStorage.setItem(`meet-participant-${eventCode}`,existing.id);
      setPhase("welcome");
      window.setTimeout(()=>setPhase("calendar"),1700);
    },900);
    return ()=>window.clearTimeout(timer);
  },[nickname,phase,participants,eventCode]);

  const saveUnavailable = async () => {
    if (!nickname.trim()) { setNotice("먼저 이름과 색상을 등록해주세요."); return; }
    if (!rangeStart || !rangeEnd || rangeEnd < rangeStart) { setNotice("종료일은 시작일 이후여야 해요."); return; }
    const dates = datesBetween(rangeStart, rangeEnd);
    if (!dates.length || dates.length > 60) { setNotice("한 번에 최대 60일까지 선택할 수 있어요."); return; }
    setSaving(true); const res = await apiFetch(`/api/events/${eventCode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: inputMode, participantId: token, dates, allDay, ranges: allDay ? [] : times }) }); const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "저장하지 못했어요."); else { localStorage.setItem("meet-nickname", nickname.trim()); localStorage.setItem("meet-color", color); await load(); closeEditor(); setNotice(`${dates.length}일의 ${modeLabel} 일정을 저장했어요.`); } setSaving(false);
  };

  const clearUnavailable = async () => {
    if (!rangeStart || !rangeEnd) return; const dates = datesBetween(rangeStart, rangeEnd); setSaving(true);
    const res = await apiFetch(`/api/events/${eventCode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "clear", participantId: token, dates }) }); const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "삭제하지 못했어요."); else { await load(); closeEditor(); setNotice(`${dates.length}일의 내 ${modeLabel} 일정을 지웠어요.`); } setSaving(false);
  };

  const copyLink = async () => { await navigator.clipboard.writeText(`https://ttzero25.github.io/canwemeet.io/?invite=${encodeURIComponent(eventCode)}`); setNotice("초대 링크를 복사했어요."); };
  const saveMemo = async () => {
    if (!me) { setNotice("먼저 이름과 색상을 등록해주세요."); return; }
    if (!memoText.trim()) return;
    setSaving(true); const res = await apiFetch(`/api/events/${eventCode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "memo", participantId: token, content: memoText.trim() }) }); const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "메모를 저장하지 못했어요."); else { setMemoText(""); await load(); setNotice("메모를 남겼어요."); } setSaving(false);
  };

  const removeParticipant = async () => {
    if (!removingParticipant || !isAdmin) return;
    setSaving(true);
    const res = await apiFetch(`/api/events/${eventCode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "removeParticipant", participantId: token, targetParticipantId: removingParticipant.id }) });
    const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "참여자를 삭제하지 못했어요.");
    else { const removedName=removingParticipant.nickname; setRemovingParticipant(null); await load(); setNotice(`${removedName} 참여자를 삭제했어요.`); }
    setSaving(false);
  };

  const saveParticipantLimit = async () => {
    if (!isAdmin) return;
    const limit=Number(participantLimit);
    if (!Number.isInteger(limit) || limit<1 || limit>20) { setNotice("최대 참여자 수는 1~20명으로 입력해주세요."); return; }
    if (limit<participants.length) { setNotice(`현재 참여자 ${participants.length}명보다 작게 설정할 수 없어요.`); return; }
    setSaving(true);
    const res=await apiFetch(`/api/events/${eventCode}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"setMaxParticipants",participantId:token,maxParticipants:limit})});
    const data=await res.json();
    if(!res.ok)setNotice(data.error??"참여 인원 한도를 변경하지 못했어요.");
    else{setMaxParticipants(limit);setNotice(`최대 참여자 수를 ${limit}명으로 변경했어요.`);}
    setSaving(false);
  };

  if (phase === "loading") return <main className="grid min-h-screen place-items-center bg-[#f4f4f4] px-5 text-center text-[#111]">{loadError ? <div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-black text-white"><X/></div><h1 className="mt-5 text-2xl font-black">초대 링크를 확인해주세요</h1><p className="mt-2 text-[#666]">{loadError}</p><a href={homeHref()} className="mt-6 inline-block rounded-xl bg-black px-5 py-3 font-bold text-white">새 캘린더 만들기</a></div> : <div><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#ddd] border-t-black"/><p className="mt-4 font-bold">초대 캘린더를 여는 중…</p></div>}</main>;

  if (phase === "onboarding") return <main className="min-h-screen bg-[#f4f4f4] px-5 py-10 text-[#111] sm:grid sm:place-items-center"><section className="w-full max-w-lg rounded-[28px] border border-[#e4e4e4] bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,.08)] sm:p-10"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-black text-white"><CalendarDays/></div><p className="mt-8 text-sm font-extrabold uppercase tracking-[.12em] text-[#777]">일정 초대</p><h1 className="mt-2 text-3xl font-black tracking-[-.04em]">{eventName}</h1><p className="mt-3 text-[#666]">기존 참여자는 등록한 이름만 입력하면 이어서 들어갈 수 있어요. 처음이라면 이름과 색상을 선택해주세요.</p><div className="mt-8"><label className="text-sm font-bold">이름 / 닉네임<input autoFocus value={nickname} onChange={e=>setNickname(e.target.value.slice(0,20))} placeholder="예: 민지" className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-4 py-3.5 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/></label><p className="mb-2 mt-5 text-sm font-bold">내 고유 색상</p><div className="grid grid-cols-10 gap-2">{COLORS.map(c=>{const owner=usedColors.get(c);return <button key={c} disabled={!!owner} onClick={()=>setColor(c)} title={owner?`${owner}님이 사용 중`:"이 색 선택"} className={`relative aspect-square rounded-full border-2 transition ${color===c?'scale-110 border-black':'border-white'} ${owner?'cursor-not-allowed opacity-15':'hover:scale-110'}`} style={{background:c}}>{color===c&&!owner&&<Check size={12} className="absolute inset-0 m-auto text-white" strokeWidth={4}/>}</button>})}</div><p className="mt-3 text-sm text-[#777]">이미 다른 참여자가 선택한 색상은 고를 수 없어요.</p>{notice&&<p className="mt-3 text-sm font-bold text-red-600">{notice}</p>}<button disabled={saving||!nickname.trim()||(!participants.some(p=>p.nickname.trim()===nickname.trim())&&!!usedColors.get(color))} onClick={saveProfile} className="mt-6 w-full rounded-xl bg-black px-5 py-4 font-extrabold text-white hover:bg-[#222] disabled:opacity-30">{saving?'입장하는 중…':'이 정보로 캘린더 입장'}</button></div></section></main>;

  if (phase === "welcome") return <main className="grid min-h-screen place-items-center bg-black px-6 text-center text-white"><div className="welcome-reveal"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-black"><Check size={30}/></div><p className="mt-8 text-lg font-bold text-[#bdbdbd]">{returning?"이미 등록된 인원이에요!":"환영합니다!"}</p><h1 className="mt-3 text-3xl font-black leading-tight tracking-[-.04em] sm:text-5xl">“{eventName}” 일정에<br/>{returning?"다시 오신 걸 환영해요.":"초대되셨습니다."}</h1><p className="mt-5 text-[#bdbdbd]">잠시 후 캘린더가 열립니다.</p></div></main>;

  return <main className="min-h-screen bg-[#f4f4f4] text-[#111111]">
    <header className="border-b border-[#e4e4e4] bg-white/95"><div className="mx-auto flex max-w-[1480px] items-center justify-between px-5 py-5 lg:px-10"><div className="flex items-center gap-3"><EventMenu currentCode={eventCode}/><a href={homeHref()} aria-label="캘린더 홈으로 이동" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black text-white"><CalendarDays size={21}/></a><div><h1 className="text-xl font-extrabold tracking-[-.04em]">{eventName}</h1><p className="text-sm text-[#666666]">{inputMode==="possible"?"서로 가능한 시간을 표시해요":"서로 안 되는 시간을 먼저 표시해요"}</p></div></div><button onClick={copyLink} className="flex items-center gap-2 rounded-xl border border-[#d4d4d4] bg-white px-4 py-2.5 text-sm font-bold shadow-sm hover:bg-[#f3f3f3]"><Copy size={16}/> 초대 링크 복사</button></div></header>
    <div className="mx-auto grid max-w-[1480px] gap-6 px-5 py-7 lg:grid-cols-[300px_1fr] lg:px-10">
      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#e4e4e4] bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,.05)]">
          <h2 className="font-extrabold">내 프로필</h2>
          <p className="mt-1 text-sm leading-5 text-[#666666]">별명과 색상은 언제든 수정할 수 있어요.</p>
          <label className="mb-2 mt-4 block text-sm font-bold">내 별명</label>
          <input value={nickname} onChange={(e)=>setNickname(e.target.value.slice(0,20))} placeholder="예: 민지" className="w-full rounded-xl border border-[#d4d4d4] px-3 py-2.5 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/>
          <p className="mb-2 mt-4 text-sm font-bold">내 고유 색상</p>
          <div className="grid grid-cols-10 gap-2">{COLORS.map(c=>{const owner=usedColors.get(c);return <button key={c} disabled={!!owner} onClick={()=>setColor(c)} title={owner?`${owner}님이 사용 중`:"이 색 선택"} aria-label={owner?`${owner}님이 사용 중인 색`:"색상 선택"} className={`relative aspect-square rounded-full border-2 transition ${color===c?'scale-110 border-black':'border-white'} ${owner?'cursor-not-allowed opacity-20':'hover:scale-110'}`} style={{background:c}}>{color===c && <Check size={12} className="absolute inset-0 m-auto text-white" strokeWidth={4}/>}</button>})}</div>
          <button disabled={saving || !nickname.trim() || !!usedColors.get(color)} onClick={saveProfile} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 font-extrabold text-white hover:bg-[#222222] disabled:cursor-not-allowed disabled:opacity-40"><Check size={17}/>{me?'별명·색상 수정 저장':'이름·색상 등록하기'}</button>
          <p className="mt-3 text-sm leading-5 text-[#666666]">달력에서 날짜를 누르고, 시작일과 종료일을 정해 {modeLabel} 기간을 한 번에 등록하세요.</p>
        </section>
        <section className="rounded-2xl border border-[#e4e4e4] bg-white p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 font-extrabold"><Users size={18}/> 참여자</h2><span className="rounded-full bg-[#f1f1f1] px-2.5 py-1 text-sm font-bold text-black">{participants.length}/{maxParticipants}명</span></div>
          {isAdmin&&<div className="mb-3 rounded-xl bg-[#f5f5f5] p-3"><label className="text-sm font-bold" htmlFor="participant-limit">최대 참여자 수</label><div className="mt-2 flex gap-2"><input id="participant-limit" type="number" min={Math.max(1,participants.length)} max={20} value={participantLimit} onChange={e=>setParticipantLimit(e.target.value.slice(0,2))} className="min-w-0 flex-1 rounded-lg border border-[#d4d4d4] bg-white px-3 py-2 text-base outline-none focus:border-black"/><button disabled={saving||Number(participantLimit)===maxParticipants} onClick={saveParticipantLimit} className="rounded-lg bg-black px-3 py-2 text-sm font-bold text-white disabled:opacity-40">적용</button></div><p className="mt-2 text-sm leading-5 text-[#666]">1~20명 · 현재 인원보다 작게 줄이려면 참여자를 먼저 삭제해주세요.</p></div>}
          {isAdmin&&<p className="mb-3 text-sm text-[#555]">관리자는 잘못 등록된 참여자를 삭제할 수 있어요.</p>}
          <div className="max-h-[360px] space-y-2 overflow-auto pr-1">{participants.length ? participants.map((p)=><div key={p.id} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-[#f7f7f7]"><span className="grid h-9 w-9 flex-none place-items-center rounded-full text-sm font-extrabold text-white" style={{background:p.color}}>{p.nickname.slice(0,1)}</span><p className="min-w-0 flex-1 truncate font-bold">{p.nickname}{p.id===adminParticipantId&&<span className="ml-1 text-sm font-medium text-[#666]">(관리자)</span>}{p.id===token&&p.id!==adminParticipantId&&<span className="ml-1 text-sm font-medium text-black">(나)</span>}</p>{isAdmin&&p.id!==adminParticipantId&&<button onClick={()=>setRemovingParticipant(p)} aria-label={`${p.nickname} 참여자 삭제`} className="shrink-0 rounded-lg p-2 text-[#777] hover:bg-red-50 hover:text-red-600"><Trash2 size={17}/></button>}</div>) : <p className="py-3 text-sm text-[#666666]">아직 참여자가 없어요.</p>}</div>
        </section>
        <section className="rounded-2xl border border-[#e4e4e4] bg-white p-5"><h2 className="flex items-center gap-2 font-extrabold"><MessageSquare size={18}/> 공유 메모</h2><p className="mt-1 text-sm text-[#666666]">일정 변동이나 참고사항을 남겨주세요.</p><div className="mt-4 flex gap-2"><textarea value={memoText} onChange={e=>setMemoText(e.target.value.slice(0,300))} placeholder="예: 이 날 일정 변동 가능할 수도" rows={3} className="min-w-0 flex-1 resize-none rounded-xl border border-[#d4d4d4] px-3 py-2.5 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/><button disabled={saving||!memoText.trim()} onClick={saveMemo} aria-label="메모 등록" className="self-end rounded-xl bg-black p-3 text-white hover:bg-[#222222] disabled:opacity-30"><Send size={18}/></button></div><div className="mt-4 max-h-[320px] space-y-3 overflow-auto">{memos.length ? memos.map(m=><div key={m.id} className="border-t border-[#eeeeee] pt-3 first:border-0 first:pt-0"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{background:m.color}}/><span className="text-sm font-extrabold">{m.nickname}</span></div><p className="mt-1 break-words text-sm leading-5 text-[#444444]">{m.content}</p></div>) : <p className="text-sm text-[#777777]">아직 남긴 메모가 없어요.</p>}</div></section>
      </aside>
      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl bg-black p-5 text-white"><p className="text-sm font-bold text-[#bdbdbd]">사용 방법</p><h3 className="mt-1 text-xl font-extrabold">{inputMode==="possible"?"가능한 시간만 표시":"안 되는 시간만 표시"}</h3><p className="mt-2 text-sm leading-5 text-[#d5d5d5]">{inputMode==="possible"?"참여자들이 가능한 날짜와 시간을 입력하면, 모두에게 겹치는 시간을 약속 후보로 보여드려요.":"날짜별로 누가 언제 안 되는지 확인하고, 표시가 비어 있는 시간을 약속 후보로 잡아보세요."}</p></section>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
      <section className="relative overflow-hidden rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_12px_40px_rgba(0,0,0,.06)]"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e4e4] px-5 py-4 sm:px-6"><div><p className="text-sm font-bold text-black">{modeLabel} 일정 캘린더</p><p className="text-xs text-[#777]">{HOLIDAY_YEARS.includes(month.getFullYear())?"대한민국 공휴일·대체공휴일 반영":"이 연도의 공휴일 정보는 준비 중이에요."}</p><h2 className="text-2xl font-extrabold tracking-[-.04em]">{month.getFullYear()}년 {month.getMonth()+1}월</h2></div><div className="flex gap-2"><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))} className="calendar-nav">이전</button><button onClick={()=>setMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1))} className="calendar-nav">오늘</button><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))} className="calendar-nav">다음</button></div></div>
        <div className="grid grid-cols-7 border-b border-[#e7e7e7] bg-[#fafafa]">{DAYS.map((d)=><div key={d} className={`py-2.5 text-center text-sm font-bold ${d==="일"?"text-red-600":"text-[#666666]"}`}>{d}</div>)}</div>
        <div className="grid grid-cols-7">{cells.map((d)=>{const date=keyOf(d);const holiday=holidayName(date);const unavailable=entries.filter(e=>e.date===date&&e.status===inputMode);const groups=participants.map(p=>({p,rows:unavailable.filter(e=>e.participantId===p.id)})).filter(g=>g.rows.length);const outside=d.getMonth()!==month.getMonth();const inSelection=!!rangeStart&&!!rangeEnd&&date>=rangeStart&&date<=rangeEnd;return <button key={date} onClick={()=>openDay(date)} className={`relative flex h-[142px] min-w-0 flex-col items-start border-b border-r border-[#e7e7e7] p-2 text-left align-top transition hover:z-10 hover:bg-[#f7f7f7] sm:h-[156px] sm:p-2.5 ${outside?'bg-[#fafafa] text-[#aaaaaa]':''} ${inSelection?'ring-2 ring-inset ring-black':''}`}><span className={`inline-grid h-7 w-7 place-items-center rounded-full text-sm font-bold ${date===todayKey()?'bg-black text-white':holiday||d.getDay()===0?'text-red-600':''}`}>{d.getDate()}</span>{holiday&&<p className="mt-1 w-full truncate text-sm font-bold text-red-600">{holiday}</p>}<div className="mt-1.5 w-full space-y-1">{groups.slice(0,3).map(({p})=><div key={p.id} className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full" style={{background:p.color}}/><span className="truncate text-sm font-medium text-neutral-700">{p.nickname}</span></div>)}</div>{groups.length>3&&<span className="mt-1 text-sm font-semibold text-neutral-500">+{groups.length-3}명</span>}</button>})}</div>{loading && <div className="absolute inset-0 grid place-items-center bg-white/70 font-bold">일정을 불러오는 중…</div>}</section>
        <div className="xl:sticky xl:top-4"><CandidateDates inputMode={inputMode} participants={participants} entries={entries} onSelect={date=>{setMonth(new Date(`${date}T12:00:00`));openDay(date)}}/></div>
      </div></div>
    </div>
    {removingParticipant&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-5 backdrop-blur-[2px]" onMouseDown={e=>{if(e.currentTarget===e.target&&!saving)setRemovingParticipant(null)}}><section role="dialog" aria-modal="true" aria-labelledby="remove-participant-title" className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"><h2 id="remove-participant-title" className="text-xl font-extrabold">참여자를 삭제할까요?</h2><p className="mt-3 leading-6 text-[#555]"><strong className="text-black">{removingParticipant.nickname}</strong>님의 등록 일정과 공유 메모가 함께 삭제됩니다.</p><div className="mt-6 grid grid-cols-2 gap-2"><button disabled={saving} onClick={()=>setRemovingParticipant(null)} className="rounded-xl border border-[#d4d4d4] px-4 py-3 font-bold hover:bg-[#f5f5f5] disabled:opacity-40">취소</button><button disabled={saving} onClick={removeParticipant} className="rounded-xl bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-40">{saving?'삭제 중…':'참여자 삭제'}</button></div></section></div>}
    {notice && <button onClick={()=>setNotice("")} className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-black px-5 py-3 text-sm font-bold text-white shadow-xl">{notice}</button>}
    {rangeStart && rangeEnd && <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(e)=>{if(e.currentTarget===e.target)closeEditor()}}><section className="max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7"><div className="flex items-start justify-between"><div><p className="text-sm font-bold text-black">날짜별 일정</p><h3 className="mt-1 text-2xl font-extrabold">{dateLabel(rangeStart)}</h3></div><button onClick={closeEditor} className="rounded-full p-2 hover:bg-[#f2f2f2]" aria-label="닫기"><X/></button></div>
      <DaySummary inputMode={inputMode} date={rangeStart} participants={participants} entries={entries}/>
      <button onClick={()=>setEditingDay(!editingDay)} className="mt-5 w-full rounded-xl bg-black px-4 py-3 font-bold text-white">{editingDay?"입력 영역 접기":`내 ${modeLabel} 일정 등록·수정`}</button>
      <div hidden={!editingDay}>
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-end gap-2"><label className="text-sm font-bold">시작일<input type="date" value={rangeStart} onChange={e=>{setRangeStart(e.target.value);if(e.target.value>rangeEnd)setRangeEnd(e.target.value)}} className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-3 py-3 text-base"/></label><span className="pb-3 text-[#777777]">–</span><label className="text-sm font-bold">종료일<input type="date" min={rangeStart} value={rangeEnd} onChange={e=>setRangeEnd(e.target.value)} className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-3 py-3 text-base"/></label></div><p className="mt-2 text-sm text-[#666666]">{dateLabel(rangeStart)}부터 {dateLabel(rangeEnd)}까지 · {datesBetween(rangeStart,rangeEnd).length}일</p>
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#f2f2f2] p-1.5"><button onClick={()=>setAllDay(true)} className={`rounded-xl px-4 py-3 font-bold ${allDay?'bg-white text-black shadow-sm':'text-[#666666]'}`}>하루 종일 {modeLabel}</button><button onClick={()=>setAllDay(false)} className={`rounded-xl px-4 py-3 font-bold ${!allDay?'bg-white text-black shadow-sm':'text-[#666666]'}`}><Clock3 size={17} className="mr-1 inline"/>특정 시간 {modeLabel}</button></div>
      {!allDay && <div className="mt-5 space-y-3"><div className="flex items-center justify-between"><p className="font-extrabold">{modeLabel} 시간대</p><button onClick={()=>setTimes([...times,{start:"18:00",end:"21:00"}])} className="text-sm font-bold text-black">시간 추가</button></div>{times.map((r,i)=><div key={i} className="flex items-center gap-2"><input type="time" value={r.start} onChange={e=>setTimes(times.map((x,j)=>j===i?{...x,start:e.target.value}:x))} className="time-input"/><span className="text-[#777777]">–</span><input type="time" value={r.end} onChange={e=>setTimes(times.map((x,j)=>j===i?{...x,end:e.target.value}:x))} className="time-input"/><button onClick={()=>setTimes(times.filter((_,j)=>j!==i))} className="rounded-lg p-2 text-[#777777] hover:bg-[#f2f2f2] hover:text-black" aria-label="시간대 삭제"><Trash2 size={18}/></button></div>)}</div>}
      <button disabled={saving} onClick={saveUnavailable} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-5 py-3.5 font-extrabold text-white hover:bg-[#222222] disabled:opacity-50"><Save size={18}/>{saving?'저장 중…':`${datesBetween(rangeStart,rangeEnd).length}일의 ${modeLabel} 일정 저장`}</button><button disabled={saving} onClick={clearUnavailable} className="mt-2 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#666666] hover:bg-[#f3f3f3]">이 기간의 내 {modeLabel} 일정 지우기</button></div></section></div>}
  </main>;
}
