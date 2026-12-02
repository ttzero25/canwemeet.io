"use client";
import { apiFetch, eventHref, homeHref } from "../lib/client-navigation";
import {useRef,useState} from 'react';
import {Menu, X, CalendarDays} from 'lucide-react';
type EventItem={code:string;name:string;participantId:string;nickname:string;color:string;role:'host'|'guest'};

export default function EventMenu({currentCode}:{currentCode?:string}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [events,setEvents]=useState<EventItem[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const open=async()=>{
    dialog.current?.showModal();setLoading(true);setError('');
    try {
      const ids=new Set<string>();
      for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i)!;if(key==='meet-participant-id'||key.startsWith('meet-participant-')){const value=localStorage.getItem(key);if(value)ids.add(value)}}
      const res=await apiFetch('/api/my-events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({identities:[...ids].slice(0,100)})});
      const data=await res.json();if(!res.ok)throw Error(data.error);setEvents(data.events);
    }catch{setError('일정을 불러오지 못했어요. 다시 시도해주세요.')}finally{setLoading(false)}
  };
  return <><button onClick={open} aria-label="내 일정 메뉴 열기" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-neutral-200 bg-white text-black hover:bg-neutral-100"><Menu size={22}/></button>
    <dialog ref={dialog} aria-labelledby="my-events-title" className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[340px] max-w-[90vw] border-0 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/35" onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX>r.right)dialog.current?.close()}}}>
      <div className="flex h-full flex-col"><div className="flex items-center justify-between border-b p-5"><h2 id="my-events-title" className="text-xl font-extrabold">내 일정</h2><button onClick={()=>dialog.current?.close()} aria-label="메뉴 닫기" className="rounded-lg p-2 hover:bg-neutral-100"><X size={20}/></button></div>
      <nav className="flex-1 space-y-7 overflow-auto p-5">{loading?<p role="status" className="text-sm text-neutral-500">일정을 불러오는 중…</p>:error?<div><p role="alert">{error}</p><button onClick={open} className="mt-3 underline">다시 시도</button></div>:['host','guest'].map(role=><section key={role}><h3 className="mb-3 text-sm font-bold text-neutral-500">{role==='host'?'내가 초대한 일정':'초대받은 일정'}</h3><div className="space-y-2">{events.filter(e=>e.role===role).length?events.filter(e=>e.role===role).map(e=><a key={e.code} href={eventHref(e.code)} onClick={()=>localStorage.setItem(`meet-participant-${e.code}`,e.participantId)} aria-current={e.code===currentCode?'page':undefined} className={`flex items-start gap-3 rounded-xl border p-3 ${e.code===currentCode?'border-black bg-neutral-100':'border-neutral-200 hover:bg-neutral-50'}`}><span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{background:e.color}}/><span className="min-w-0"><span className="block break-words font-bold">{e.name}</span><span className="mt-1 block text-sm text-neutral-500">{e.nickname}</span></span></a>):<p className="text-sm text-neutral-500">아직 일정이 없어요.</p>}</div></section>)}</nav>
      <div className="border-t p-5"><a href={homeHref()} className="flex items-center justify-center gap-2 rounded-xl bg-black p-3 font-bold text-white"><CalendarDays size={18}/>새 일정 만들기</a><p className="mt-3 text-xs leading-5 text-neutral-500">새 기기에서는 초대 링크로 들어가 기존 이름으로 참여하면 목록에 표시돼요.</p></div></div>
    </dialog></>;
}
