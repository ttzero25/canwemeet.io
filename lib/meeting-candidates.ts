export type BusyEntry = { participantId: string; date: string; status: string; start: string | null; end: string | null };
const minutes = (s: string) => Number(s.slice(0,2))*60+Number(s.slice(3));
const time = (m: number) => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
export function meetingCandidates(year: number, participantIds: string[], entries: BusyEntry[], today: string) {
  const members = new Set(participantIds);
  if (!members.size) return [];
  const result: {date: string; windows: {start:string;end:string}[]}[] = [];
  for(let month=1; month<=2; month++) {
    const days = new Date(Date.UTC(year,month,0)).getUTCDate();
    for(let day=1;day<=days;day++) {
      const date = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      if(date<today)continue;
      const rows = entries.filter(e=>members.has(e.participantId)&&e.date===date&&e.status==='unavailable');
      if(rows.some(e=>!e.start||!e.end))continue;
      // Search 09:00–22:00; merge everyone's unavailable intervals before subtracting.
      const busy = rows.map(e=>[Math.max(540,minutes(e.start!)),Math.min(1320,minutes(e.end!))]).filter(([s,e])=>s<e).sort((a,b)=>a[0]-b[0]);
      let cursor=540;const windows:{start:string;end:string}[]=[];
      for(const [s,e] of busy){if(s-cursor>=60)windows.push({start:time(cursor),end:time(s)});cursor=Math.max(cursor,e);}
      if(1320-cursor>=60)windows.push({start:time(cursor),end:'22:00'});
      if(windows.length)result.push({date,windows});
    }
  }
  return result;
}
