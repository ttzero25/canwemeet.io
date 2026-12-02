"use client";
import { apiFetch, eventHref, homeHref } from "../lib/client-navigation";

import EventMenu from "./event-menu";
import { useEffect, useState } from "react";
import { CalendarDays, Check, Link2, LogIn, Plus, Users } from "lucide-react";

const COLORS = ["#E5484D","#D6409F","#8E4EC6","#6E56CF","#3E63DD","#0091FF","#00A2C7","#12A594","#30A46C","#46A758","#A8A928","#D5A000","#F5A623","#F76B15","#E54D2E","#7C5C46","#697177","#A35C8F","#2B7A78","#4F7CAC"];

export default function CreateEvent() {
  const [inputMode,setInputMode]=useState<"possible"|"unavailable">("unavailable");
  const [maxParticipants,setMaxParticipants]=useState(20);
  const [name,setName]=useState(""); const [nickname,setNickname]=useState(""); const [color,setColor]=useState(COLORS[0]); const [token,setToken]=useState(""); const [loading,setLoading]=useState(false); const [error,setError]=useState("");
  const [inviteLink,setInviteLink]=useState(""); const [inviteError,setInviteError]=useState("");
  useEffect(()=>{let id=localStorage.getItem("meet-participant-id");if(!id){id=crypto.randomUUID();localStorage.setItem("meet-participant-id",id)}setToken(id);setNickname(localStorage.getItem("meet-nickname")??"");setColor(localStorage.getItem("meet-color")??COLORS[0])},[]);
  const openInvite=()=>{const value=inviteLink.trim();let code=/^[a-f0-9]{12}$/i.test(value)?value:"";if(!code){try{const url=new URL(value);code=url.searchParams.get("invite")??url.pathname.match(/\/e\/([a-f0-9]{12})(?:\/|$)/i)?.[1]??""}catch{}}if(!/^[a-f0-9]{12}$/i.test(code)){setInviteError("올바른 초대 링크를 입력해주세요.");return}setInviteError("");location.href=eventHref(code.toLowerCase())};
  const create=async()=>{if(!name.trim()||!nickname.trim()){setError("약속 이름과 이름 / 닉네임을 입력해주세요.");return}if(!Number.isInteger(maxParticipants)||maxParticipants<1||maxParticipants>20){setError("최대 참여자 수는 1~20명으로 입력해주세요.");return}setLoading(true);setError("");const res=await apiFetch("/api/events",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({inputMode,maxParticipants,name:name.trim(),participantId:token,nickname:nickname.trim(),color})});const data=await res.json();if(!res.ok){setError(data.error??"캘린더를 만들지 못했어요.");setLoading(false);return}localStorage.setItem("meet-nickname",nickname.trim());localStorage.setItem("meet-color",color);localStorage.setItem(`meet-joined-${data.code}`,"1");location.href=eventHref(data.code,true)};
  return <main className="min-h-screen bg-[#f4f4f4] px-4 py-5 text-[#111] sm:grid sm:place-items-center sm:px-5 sm:py-7"><div className="w-full max-w-6xl overflow-hidden rounded-[24px] border border-[#e4e4e4] bg-white shadow-[0_20px_60px_rgba(0,0,0,.08)] lg:grid lg:grid-cols-[.9fr_1.1fr]">
    <section className="flex min-h-[520px] flex-col justify-between bg-black p-7 text-white sm:p-10"><div><div className="flex items-center gap-3"><EventMenu/><a href={homeHref()} aria-label="캘린더 홈으로 이동" className="grid h-11 w-11 place-items-center rounded-xl bg-white text-black"><CalendarDays size={22}/></a></div><h1 className="mt-8 max-w-md text-4xl font-black leading-[1.08] tracking-[-.05em] sm:text-5xl">함께 만날 시간을<br/>더 간단하게.</h1><p className="mt-4 max-w-md text-base leading-7 text-[#bdbdbd]">약속별 전용 초대 링크를 만들고, 가능한 날짜 또는 불가능한 날짜를 모아 약속을 정해보세요.</p></div><div className="mt-10 flex gap-6 text-sm font-bold text-[#d0d0d0]"><span className="flex items-center gap-2"><Users size={17}/> 1~20명 설정</span><span className="flex items-center gap-2"><Check size={17}/> 링크 전용 입장</span></div></section>
    <section className="p-6 sm:p-8">
      <div className="border-b border-neutral-200 pb-5">
        <p className="flex items-center gap-2 text-sm font-extrabold text-neutral-500"><Link2 size={16}/> 초대받은 일정</p>
        <h2 className="mt-1 text-xl font-black tracking-[-.04em]">초대 링크로 들어가기</h2>
        <div className="mt-3 flex gap-2"><input value={inviteLink} onChange={e=>{setInviteLink(e.target.value);setInviteError("")}} onKeyDown={e=>{if(e.key==="Enter")openInvite()}} aria-label="받은 초대 링크" placeholder="초대 링크를 붙여 넣어주세요" className="min-w-0 flex-1 rounded-xl border border-[#d4d4d4] px-4 py-2.5 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/><button onClick={openInvite} className="flex shrink-0 items-center gap-2 rounded-xl bg-black px-4 py-2.5 font-bold text-white hover:bg-[#222]"><LogIn size={18}/>입장</button></div>
        {inviteError&&<p className="mt-2 text-sm font-bold text-red-600">{inviteError}</p>}
      </div>
      <p className="mt-5 text-sm font-extrabold uppercase tracking-[.12em] text-[#777]">새 약속</p>
      <h2 className="mt-1 text-2xl font-black tracking-[-.04em]">초대 캘린더 만들기</h2>
      <div className="mt-5 space-y-4">
        <fieldset><legend className="mb-2 text-sm font-bold">어떤 날짜를 모을까요?</legend><div className="grid grid-cols-2 gap-3">{(["possible","unavailable"] as const).map(mode=><label key={mode} className={`cursor-pointer rounded-xl border-2 p-3 ${inputMode===mode?"border-black bg-neutral-100":"border-neutral-200"}`}><input type="radio" name="inputMode" value={mode} checked={inputMode===mode} onChange={()=>setInputMode(mode)} className="mr-2 accent-black"/><span className="text-sm font-bold">{mode==="possible"?"가능한 날짜":"불가능한 날짜"}</span><span className="mt-1 block text-sm text-neutral-500">{mode==="possible"?"만날 수 있는 날과 시간":"만날 수 없는 날과 시간"}</span></label>)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_140px]">
          <label className="block text-sm font-bold">약속 이름<input value={name} onChange={e=>setName(e.target.value.slice(0,50))} placeholder="예: 12월 동창 모임" className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-4 py-3 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/></label>
          <label className="block text-sm font-bold">이름 / 닉네임<input value={nickname} onChange={e=>setNickname(e.target.value.slice(0,20))} placeholder="예: 민지" className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-4 py-3 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/></label>
          <label className="block text-sm font-bold">최대 참여자<input type="number" min={1} max={20} value={maxParticipants} onChange={e=>setMaxParticipants(Number(e.target.value))} className="mt-2 block w-full rounded-xl border border-[#d4d4d4] px-4 py-3 text-base outline-none focus:border-black focus:ring-2 focus:ring-black/10"/></label>
        </div>
        <div><p className="text-sm font-bold">내 고유 색상</p><div className="mt-2 grid grid-cols-10 gap-2">{COLORS.map(c=><button key={c} onClick={()=>setColor(c)} aria-label="색상 선택" className={`relative aspect-square rounded-full border-2 transition ${color===c?'scale-110 border-black':'border-white hover:scale-110'}`} style={{background:c}}>{color===c&&<Check size={12} className="absolute inset-0 m-auto text-white" strokeWidth={4}/>}</button>)}</div></div>
        {error&&<p className="text-sm font-bold text-red-600">{error}</p>}
        <button disabled={loading} onClick={create} className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-5 py-3.5 font-extrabold text-white hover:bg-[#222] disabled:opacity-40"><Plus size={19}/>{loading?"만드는 중…":"초대 캘린더 만들기"}</button>
      </div>
    </section>
  </div></main>;
}
