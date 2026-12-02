"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, Copy, Plus, Save, Trash2, Users, X } from "lucide-react";

type Range = { start: string; end: string };
type DayInput = { status: "possible" | "unavailable"; ranges: Range[] };
type Participant = { id: string; nickname: string; color: string; updatedAt: string };
type Entry = { participantId: string; date: string; status: "possible" | "unavailable"; start: string | null; end: string | null };

const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());

function commonTime(entries: Entry[], participantCount: number) {
  if (!participantCount || entries.some((e) => e.status === "unavailable")) return null;
  const byPerson = new Map<string, Entry[]>();
  entries.filter((e) => e.status === "possible").forEach((e) => byPerson.set(e.participantId, [...(byPerson.get(e.participantId) ?? []), e]));
  if (byPerson.size !== participantCount) return null;
  let shared = [...byPerson.values()][0].map((r) => ({ start: r.start!, end: r.end! }));
  for (const ranges of [...byPerson.values()].slice(1)) {
    shared = shared.flatMap((a) => ranges.map((b) => ({ start: a.start > b.start! ? a.start : b.start!, end: a.end < b.end! ? a.end : b.end! }))).filter((r) => r.start < r.end);
    if (!shared.length) return null;
  }
  const mins = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const best = shared.sort((a, b) => (mins(b.end) - mins(b.start)) - (mins(a.end) - mins(a.start)))[0];
  return `${best.start}–${best.end}`;
}

export default function ScheduleApp() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [token, setToken] = useState("");
  const [nickname, setNickname] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<DayInput>({ status: "possible", ranges: [{ start: "18:00", end: "21:00" }] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = async () => {
    const res = await fetch("/api/schedule", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) { setParticipants(data.participants); setEntries(data.entries); }
    setLoading(false);
  };

  useEffect(() => {
    let id = localStorage.getItem("meet-participant-id");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("meet-participant-id", id); }
    setToken(id);
    setNickname(localStorage.getItem("meet-nickname") ?? "");
    setColor(localStorage.getItem("meet-color") ?? COLORS[0]);
    load();
    const refresh = window.setInterval(load, 15000);
    return () => window.clearInterval(refresh);
  }, []);

  const me = participants.find((p) => p.id === token);
  useEffect(() => { if (me) { if (!nickname) setNickname(me.nickname); setColor(me.color); } }, [me]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [month]);

  const usedColors = new Map(participants.filter(p => p.id !== token).map(p => [p.color, p.nickname]));
  const openDay = (date: string) => {
    const mine = entries.filter((e) => e.participantId === token && e.date === date);
    setDraft(mine.length ? { status: mine[0].status, ranges: mine[0].status === "possible" ? mine.map((e) => ({ start: e.start!, end: e.end! })) : [{ start: "18:00", end: "21:00" }] } : { status: "possible", ranges: [{ start: "18:00", end: "21:00" }] });
    setSelected(date);
  };

  const saveDay = async () => {
    if (!nickname.trim()) { setNotice("먼저 닉네임을 입력해주세요."); return; }
    if (!selected) return;
    setSaving(true); setNotice("");
    const res = await fetch("/api/schedule", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ participantId: token, nickname: nickname.trim(), color, date: selected, status: draft.status, ranges: draft.status === "possible" ? draft.ranges : [] }) });
    const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "저장하지 못했어요.");
    else { localStorage.setItem("meet-nickname", nickname.trim()); localStorage.setItem("meet-color", color); await load(); setSelected(null); setNotice("일정을 저장했어요."); }
    setSaving(false);
  };

  const saveProfile = async () => {
    if (!nickname.trim()) { setNotice("닉네임을 입력해주세요."); return; }
    setSaving(true);
    const res = await fetch("/api/schedule", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "profile", participantId: token, nickname: nickname.trim(), color }) });
    const data = await res.json();
    if (!res.ok) setNotice(data.error ?? "등록하지 못했어요.");
    else { localStorage.setItem("meet-nickname", nickname.trim()); localStorage.setItem("meet-color", color); await load(); setNotice("이름과 색상을 등록했어요."); }
    setSaving(false);
  };

  const copyLink = async () => { await navigator.clipboard.writeText(location.href); setNotice("초대 링크를 복사했어요."); };

  return <main className="min-h-screen bg-[#f7f8f3] text-[#182018]">
    <header className="border-b border-[#dfe4d8] bg-[#f7f8f3]/95"><div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-5 lg:px-10">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f6b4f] text-white"><CalendarDays size={21}/></div><div><h1 className="text-xl font-extrabold tracking-[-.04em]">언제 만나?</h1><p className="text-sm text-[#657065]">우리 모두 되는 시간을 찾아요</p></div></div>
      <button onClick={copyLink} className="flex items-center gap-2 rounded-xl border border-[#cfd7cb] bg-white px-4 py-2.5 text-sm font-bold shadow-sm hover:bg-[#f1f5ef]"><Copy size={16}/> 초대 링크 복사</button>
    </div></header>

    <div className="mx-auto grid max-w-[1400px] gap-6 px-5 py-7 lg:grid-cols-[300px_1fr] lg:px-10">
      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#dfe4d8] bg-white p-5 shadow-[0_8px_30px_rgba(40,60,38,.06)]">
          <label className="mb-2 block text-sm font-bold">내 닉네임</label>
          <input value={nickname} onChange={(e)=>setNickname(e.target.value.slice(0,20))} placeholder="예: 민지" className="w-full rounded-xl border border-[#cfd7cb] px-3 py-2.5 text-base outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15"/>
          <p className="mb-2 mt-4 text-sm font-bold">내 고유 색상</p><div className="grid grid-cols-10 gap-2">{COLORS.map(c=>{const owner=usedColors.get(c);return <button key={c} disabled={!!owner} onClick={()=>setColor(c)} title={owner?`${owner}님이 사용 중`:"이 색 선택"} aria-label={owner?`${owner}님이 사용 중인 색`:"색상 선택"} className={`relative aspect-square rounded-full border-2 transition ${color===c?'scale-110 border-[#182018]':'border-white'} ${owner?'cursor-not-allowed opacity-20':'hover:scale-110'}`} style={{background:c}}>{color===c && <Check size={12} className="absolute inset-0 m-auto text-white" strokeWidth={4}/>}</button>})}</div>
          <button disabled={saving || !!usedColors.get(color)} onClick={saveProfile} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f6b4f] px-4 py-3 font-extrabold text-white hover:bg-[#195a42] disabled:cursor-not-allowed disabled:opacity-40"><Check size={17}/>{me?'프로필 변경 저장':'이름·색상 등록하기'}</button>
          <p className="mt-3 text-sm leading-5 text-[#687268]">다른 참여자와 겹치지 않는 색을 골라주세요. 이미 선택된 색은 고를 수 없어요.</p>
        </section>
        <section className="rounded-2xl border border-[#dfe4d8] bg-white p-5"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 font-extrabold"><Users size={18}/> 참여자</h2><span className="rounded-full bg-[#e9f3ed] px-2.5 py-1 text-sm font-bold text-[#1f6b4f]">{participants.length}/20명</span></div><div className="max-h-[420px] space-y-3 overflow-auto pr-1">{participants.length ? participants.map((p)=><div key={p.id} className="flex items-center gap-3"><span className="grid h-9 w-9 flex-none place-items-center rounded-full text-sm font-extrabold text-white" style={{background:p.color}}>{p.nickname.slice(0,1)}</span><div className="min-w-0"><p className="truncate font-bold">{p.nickname}{p.id===token && <span className="ml-1 text-sm font-medium text-[#1f6b4f]">(나)</span>}</p><p className="text-xs text-[#7a8379]">일정 등록됨</p></div></div>) : <p className="py-3 text-sm text-[#687268]">아직 참여자가 없어요. 첫 일정을 등록해보세요.</p>}</div></section>
        <section className="rounded-2xl bg-[#18392d] p-5 text-white"><p className="text-sm font-bold text-[#b9d7c7]">가장 좋은 시간</p><h3 className="mt-1 text-xl font-extrabold">초록색 날짜를 확인하세요</h3><p className="mt-2 text-sm leading-5 text-[#cfe1d7]">모든 참여자가 가능하다고 입력한 공통 시간이 표시됩니다.</p></section>
      </aside>

      <section className="relative overflow-hidden rounded-2xl border border-[#dfe4d8] bg-white shadow-[0_12px_40px_rgba(40,60,38,.08)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e3e7df] px-5 py-5 sm:px-7"><div><p className="text-sm font-bold text-[#1f6b4f]">공유 캘린더</p><h2 className="text-2xl font-extrabold tracking-[-.04em]">{month.getFullYear()}년 {month.getMonth()+1}월</h2></div><div className="flex gap-2"><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))} className="calendar-nav">이전</button><button onClick={()=>setMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1))} className="calendar-nav">오늘</button><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))} className="calendar-nav">다음</button></div></div>
        <div className="grid grid-cols-7 border-b border-[#e6e9e3] bg-[#fafbf8]">{DAYS.map((d,i)=><div key={d} className={`py-3 text-center text-sm font-bold ${i===0?'text-[#c75a5a]':i===6?'text-[#466eb2]':'text-[#657065]'}`}>{d}</div>)}</div>
        <div className="grid grid-cols-7">{cells.map((d)=>{const date=keyOf(d);const dayEntries=entries.filter(e=>e.date===date);const participantIds=[...new Set(dayEntries.map(e=>e.participantId))];const best=commonTime(dayEntries,participants.length);const outside=d.getMonth()!==month.getMonth();return <button key={date} onClick={()=>openDay(date)} className={`relative min-h-[112px] border-b border-r border-[#e6e9e3] p-2 text-left transition hover:z-10 hover:bg-[#f3f7f1] sm:min-h-[132px] sm:p-3 ${outside?'bg-[#fafbf8] text-[#aeb5ab]':''}`}><span className={`inline-grid h-7 w-7 place-items-center rounded-full text-sm font-bold ${date===todayKey()?'bg-[#182018] text-white':''}`}>{d.getDate()}</span>{best && <div className="mt-2 rounded-lg bg-[#ddf1e4] px-2 py-1.5 text-xs font-extrabold text-[#17603f]"><Clock3 size={12} className="mb-0.5 inline"/> {best}</div>}<div className="mt-2 flex flex-wrap gap-1">{participantIds.slice(0,10).map(id=>{const p=participants.find(x=>x.id===id);return p?<span key={id} title={p.nickname} className="h-2.5 w-2.5 rounded-full" style={{background:p.color}}/>:null})}{participantIds.length>10&&<span className="text-[10px] font-bold text-[#657065]">+{participantIds.length-10}</span>}</div>{participantIds.length>0 && <p className="mt-1 text-xs font-bold text-[#657065]">{participantIds.length}/{participants.length}명</p>}</button>})}</div>
        {loading && <div className="absolute inset-0 grid place-items-center bg-white/70 font-bold">일정을 불러오는 중…</div>}
      </section>
    </div>

    {notice && <button onClick={()=>setNotice("")} className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#182018] px-5 py-3 text-sm font-bold text-white shadow-xl">{notice}</button>}
    {selected && <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(e)=>{if(e.currentTarget===e.target)setSelected(null)}}><section className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7"><div className="flex items-start justify-between"><div><p className="text-sm font-bold text-[#1f6b4f]">내 일정 입력</p><h3 className="mt-1 text-2xl font-extrabold">{selected.replaceAll("-", ". ")}</h3></div><button onClick={()=>setSelected(null)} className="rounded-full p-2 hover:bg-[#f2f4ef]" aria-label="닫기"><X/></button></div>
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#f2f5ef] p-1.5"><button onClick={()=>setDraft({...draft,status:"possible"})} className={`rounded-xl px-4 py-3 font-bold ${draft.status==='possible'?'bg-white text-[#1f6b4f] shadow-sm':'text-[#697268]'}`}><Check size={17} className="mr-1 inline"/> 시간 입력</button><button onClick={()=>setDraft({...draft,status:"unavailable"})} className={`rounded-xl px-4 py-3 font-bold ${draft.status==='unavailable'?'bg-white text-[#b94747] shadow-sm':'text-[#697268]'}`}><X size={17} className="mr-1 inline"/> 하루 종일 불가</button></div>
      {draft.status==='possible' && <div className="mt-5 space-y-3"><div className="flex items-center justify-between"><p className="font-extrabold">가능한 시간대</p><button onClick={()=>setDraft({...draft,ranges:[...draft.ranges,{start:"18:00",end:"21:00"}]})} className="flex items-center gap-1 text-sm font-bold text-[#1f6b4f]"><Plus size={16}/> 시간 추가</button></div>{draft.ranges.map((r,i)=><div key={i} className="flex items-center gap-2"><input type="time" value={r.start} onChange={e=>setDraft({...draft,ranges:draft.ranges.map((x,j)=>j===i?{...x,start:e.target.value}:x)})} className="time-input"/><span className="text-[#7a8379]">–</span><input type="time" value={r.end} onChange={e=>setDraft({...draft,ranges:draft.ranges.map((x,j)=>j===i?{...x,end:e.target.value}:x)})} className="time-input"/><button onClick={()=>setDraft({...draft,ranges:draft.ranges.filter((_,j)=>j!==i)})} className="rounded-lg p-2 text-[#8c958a] hover:bg-red-50 hover:text-red-600" aria-label="시간대 삭제"><Trash2 size={18}/></button></div>)}</div>}
      <button disabled={saving} onClick={saveDay} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f6b4f] px-5 py-3.5 font-extrabold text-white hover:bg-[#195a42] disabled:opacity-50"><Save size={18}/>{saving?'저장 중…':'이 일정 저장하기'}</button></section></div>}
  </main>;
}
