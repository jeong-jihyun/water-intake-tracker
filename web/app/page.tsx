'use client';
import Link from 'next/link';
import { EntryList } from '@/components/EntryList';
import { BigCup, CupIcon, Logo } from '@/components/ui';
import { addEntry, useNow, useStore } from '@/lib/store';
import { dayLabel, dayOf, num, onDay, stamp, total, type Cup } from '@/lib/sip';

export default function Home() {
  const { ready, broken, entries, cups, goal } = useStore();
  const now = useNow();
  const day = now ? dayOf(now) : '';
  const list = onDay(entries, day);
  const ml = total(list);
  const quick = (c: Cup) => {
    const done = goal && ml < goal && ml + c.amountMl >= goal;
    return addEntry({ consumedAt: stamp(new Date()), amountMl: c.amountMl, beverageType: '물' }, `${num(c.amountMl)}ml 기록${done ? ', 오늘 목표를 채웠어요' : '했어요'}`);
  };
  return (
    <>
      <div className="top"><div className="mark"><Logo size={34} /><b>물한잔</b></div><span className="mute date">{day && dayLabel(day)}</span></div>
      <div className="cols">
        <div className="hero">
          <BigCup ml={ml} goal={goal} />
          <div className="txt">
            <p className="mute">오늘 마신 양</p>
            <p className="big">{num(ml)}<small>ml</small></p>
            <p className={goal && ml >= goal ? 'left ok' : 'left'}>{goal ? (ml >= goal ? '오늘 목표를 채웠어요' : `목표까지 ${num(goal - ml)}ml`) : ready ? `${list.length}번 기록` : ' '}</p>
          </div>
        </div>
        <div>
          <section className="sec">
            <div className="hd"><h2>한 번 눌러 기록</h2><Link className="lnk" href="/settings#cups">컵 바꾸기</Link></div>
            <div className="quick">
              {cups.filter((c) => c.onHome).slice(0, 3).map((c) => (
                <button key={c.id} onClick={() => quick(c)} disabled={!ready || broken} aria-label={`${c.name} ${num(c.amountMl)}밀리리터 기록`}><CupIcon ml={c.amountMl} /><b>{num(c.amountMl)}ml</b><span>{c.name}</span></button>
              ))}
            </div>
          </section>
          <section className="sec">
            <div className="hd"><h2>오늘 기록</h2><Link className="lnk" href="/log">날짜별 보기</Link></div>
            {ready && <EntryList list={list} empty="아직 기록이 없어요. 컵을 누르면 바로 기록돼요." />}
          </section>
        </div>
      </div>
    </>
  );
}
