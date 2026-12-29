'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { EntryList } from '@/components/EntryList';
import { EntrySheet } from '@/components/EntrySheet';
import { Icon } from '@/components/ui';
import { useNow, useStore } from '@/lib/store';
import { addDays, dayLabel, dayOf, isDay, num, onDay, total } from '@/lib/sip';

function Log() {
  const { ready, entries, goal } = useStore();
  const now = useNow();
  const router = useRouter();
  const asked = useSearchParams().get('d');
  const [adding, setAdding] = useState(false);
  if (!now) return null;
  const today = dayOf(now);
  const day = isDay(asked) && asked <= today ? asked : today;
  const list = onDay(entries, day);
  const ml = total(list);
  const go = (d: string) => { if (isDay(d) && d <= today) router.replace(d === today ? '/log' : `/log?d=${d}`, { scroll: false }); };
  return (
    <div className="cols">
      <div>
        <div className="day">
          <button className="icb" onClick={() => go(addDays(day, -1))} aria-label="전날"><Icon name="prev" /></button>
          <b aria-live="polite">{day === today ? '오늘, ' : ''}{dayLabel(day)}</b>
          <button className="icb" onClick={() => go(addDays(day, 1))} disabled={day >= today} aria-label="다음 날"><Icon name="next" /></button>
        </div>
        <div className="card sum"><p className="big">{num(ml)}<small>ml</small></p><p className="mute">{list.length}번 기록{goal ? ` · 목표의 ${Math.round((ml / goal) * 100)}%` : ''}</p></div>
        <label className="f" htmlFor="pick">날짜 고르기</label>
        <input id="pick" type="date" max={today} value={day} onChange={(e) => go(e.target.value)} />
        {day !== today && <button className="lnk" onClick={() => go(today)}>오늘로 가기</button>}
      </div>
      <section className="sec">
        <div className="hd"><h2>마신 기록</h2><button className="lnk" onClick={() => setAdding(true)}>이 날짜에 추가</button></div>
        {ready && <EntryList list={list} empty="이날은 기록이 없어요. 빠뜨린 한 잔이 있으면 추가해 주세요." />}
      </section>
      {adding && <EntrySheet day={day} onClose={() => setAdding(false)} />}
    </div>
  );
}
export default function Page() {
  return <><div className="top"><h1>기록</h1></div><Suspense><Log /></Suspense></>;
}
