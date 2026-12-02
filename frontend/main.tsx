import React from 'react';
import {createRoot} from 'react-dom/client';
import CreateEvent from '../app/create-event';
import ScheduleApp from '../app/schedule-app';
import '../app/globals.css';

const code=new URLSearchParams(location.search).get('invite');
createRoot(document.getElementById('root')!).render(
  code ? /^[a-f0-9]{12}$/.test(code) ? <ScheduleApp eventCode={code}/> : <main className="grid min-h-screen place-items-center"><div><h1 className="text-xl font-bold">초대 링크를 확인해주세요.</h1><a href="/canwemeet.io/" className="mt-4 block underline">첫 화면으로 이동</a></div></main> : <CreateEvent/>
);
