'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Icon } from '@/components/ui';
import { useNow, useStore } from '@/lib/store';
import { addMonth, byDrink, dayLabel, dayOf, entryDay, hasCaffeine, isMonth, last7, liters, monthDays, num, streak, summary, totals } from '@/lib/sip';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const weekday = (d: string) => new Date(`${d}T12:00`).getDay();

function Stats() {
  const { ready, entries, goal, caffeine } = useStore();
  const now = useNow();
  const router = useRouter();
  const asked = useSearchParams().get('m');
  if (!now || !ready) return null;
  const today = dayOf(now);
  const thisMonth = today.slice(0, 7);
  const firstMonth = entries.reduce((a, e) => (entryDay(e) < a ? entryDay(e) : a), today).slice(0, 7);
  const month = isMonth(asked) ? (asked > thisMonth ? thisMonth : asked) : null;
  const days = month ? monthDays(month) : last7(today);
  const sums = totals(entries);
  const sum = (d: string) => sums.get(d) ?? 0;
  const s = summary(sums, days, goal);
  const run = goal ? streak(sums, goal, today) : 0;
  const list = entries.filter((e) => entryDay(e) >= days[0] && entryDay(e) <= days[days.length - 1]);
  const mix = byDrink(list);
  const all = mix.reduce((a, x) => a + x.ml, 0);
  const top = Math.max(goal ?? 0, 1000, ...days.map(sum)) * 1.08;
  const go = (m: string | null) => router.replace(m ? `/stats?m=${m}` : '/stats', { scroll: false });
  const open = (d: string) => router.push(d === today ? '/log' : `/log?d=${d}`);
  return (
    <>
      <div className="top"><h1>통계</h1><div className="chips" role="group" aria-label="기간"><button aria-pressed={!month} onClick={() => go(null)}>7일</button><button aria-pressed={!!month} onClick={() => go(thisMonth)}>한 달</button></div></div>
      <div className="cols">
        <div className="card">
          {month ? (
            <>
              <div className="day">
                <button className="icb" onClick={() => go(addMonth(month, -1))} disabled={month <= firstMonth} aria-label="지난달"><Icon name="prev" /></button>
                <b aria-live="polite">{month.slice(0, 4)}년 {Number(month.slice(5))}월</b>
                <button className="icb" onClick={() => go(addMonth(month, 1))} disabled={month >= thisMonth} aria-label="다음 달"><Icon name="next" /></button>
              </div>
              <div className="cal">
                {WEEK.map((w) => <span key={w} className="mute">{w}</span>)}
                {Array.from({ length: weekday(days[0]) }, (_, i) => <span key={i} />)}
                {days.map((d) => <button key={d} disabled={d > today} className={d === today ? 'td' : undefined} onClick={() => open(d)} aria-label={`${dayLabel(d)} ${num(sum(d))}밀리리터${goal && sum(d) >= goal ? ', 목표 채움' : ''}`}><i style={{ height: `${Math.min(100, (sum(d) / (goal ?? top)) * 100)}%` }} /><span>{Number(d.slice(8))}</span></button>)}
              </div>
              <p className="mute caf">{goal ? '칸이 가득 차면 목표를 채운 날이에요' : '많이 마신 날일수록 높이 차요'}</p>
            </>
          ) : (
            <>
              <h2 className="gap">최근 7일</h2>
              <div className="bars">
                {days.map((d) => <button key={d} className={d === today ? 'td' : undefined} onClick={() => open(d)} aria-label={`${dayLabel(d)} ${num(sum(d))}밀리리터`}><span>{sum(d) ? liters(sum(d)) : '–'}</span><span className="t"><i style={{ height: `${(sum(d) / top) * 100}%` }} /></span><span>{d === today ? '오늘' : WEEK[weekday(d)]}</span></button>)}
                {goal && <span className="goal" style={{ bottom: 24 + (166 * goal) / top }} />}
              </div>
              {goal && <p className="mute caf">점선은 내 목표 {num(goal)}ml</p>}
            </>
          )}
        </div>
        <div>
          <div className="nums">
            <div><b>{num(s.average)}</b><span>평균 ml</span></div>
            <div><b>{s.days}일</b><span>기록한 날</span></div>
            <div>{goal ? <><b>{s.hit}일</b><span>목표 채운 날</span></> : <><b>{num(list.length)}번</b><span>기록 횟수</span></>}</div>
          </div>
          {run > 1 && <p className="card gap"><b>{run}일 이어서</b> 목표를 채웠어요.</p>}
          {mix.length ? (
            <div className="card">
              <h2>무엇을 마셨나</h2>
              {mix.map((x) => <div className="mix" key={x.name}><span>{x.name}</span><span className="tr"><i className={x.drink && caffeine.includes(x.drink) ? 'c' : undefined} style={{ width: `${(x.ml / all) * 100}%` }} /></span><b>{num(x.ml)}ml</b></div>)}
              {caffeine.length > 0 && <p className="mute gapt">카페인 음료 <b className="tag">{list.filter((e) => hasCaffeine(e, caffeine)).length}잔</b> ({caffeine.join('·')})</p>}
            </div>
          ) : <p className="card empty">이 기간에는 기록이 없어요.</p>}
        </div>
      </div>
    </>
  );
}
export default function Page() { return <Suspense><Stats /></Suspense>; }
