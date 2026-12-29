'use client';
import { useEffect, useState } from 'react';
import { Install } from '@/components/Install';
import { CupSheet } from '@/components/CupSheet';
import { Sheet, Switch } from '@/components/ui';
import { say, savePrefs, useStore, wipe } from '@/lib/store';
import { CAFFEINE, DEFAULT_CAFFEINE, MAX_CUPS, MAX_GOAL, MAX_HOME, MIN_GOAL, goalError, num, type Cup } from '@/lib/sip';

const LOOKS = [['auto', '기기 설정대로'], ['light', '밝게'], ['dark', '어둡게']] as const;

function Goal({ goal }: { goal: number }) {
  const [v, setV] = useState(String(goal));
  const [err, setErr] = useState('');
  useEffect(() => setV(String(goal)), [goal]);
  const step = (n: number) => { const from = goalError(Number(v)) ? goal : Number(v); setErr(''); setV(String(Math.min(MAX_GOAL, Math.max(MIN_GOAL, from + n)))); savePrefs({ goal: Math.min(MAX_GOAL, Math.max(MIN_GOAL, from + n)) }); };
  const commit = () => { const n = v.trim() ? Number(v) : NaN; const e = goalError(n); setErr(e); if (!e && n !== goal) savePrefs({ goal: n }); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); commit(); }} noValidate>
      <div className="step">
        <button type="button" onClick={() => step(-100)} aria-label="100 줄이기">−</button>
        <input id="goal" type="number" inputMode="numeric" enterKeyHint="done" value={v} onChange={(e) => setV(e.target.value)} onFocus={(e) => e.target.select()} onBlur={commit} aria-label="하루 목표 ml" aria-describedby="goal-err" />
        <button type="button" onClick={() => step(100)} aria-label="100 늘리기">+</button>
      </div>
      <p className="err" id="goal-err" role="alert">{err}</p>
      <p className="mute">스스로 정하는 기록 기준이에요. 질환·임신·약 복용 등으로 수분 조절이 필요하면 의료진과 상의하세요.</p>
    </form>
  );
}

export default function Settings() {
  const { ready, entries, cups, goal, caffeine, look } = useStore();
  const [last, setLast] = useState(2000);
  const [cup, setCup] = useState<Cup | 'new' | null>(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => { if (goal) setLast(goal); }, [goal]);
  useEffect(() => { if (ready && location.hash === '#cups') document.getElementById('cups')?.scrollIntoView(); }, [ready]);
  function toggleHome(c: Cup) {
    const n = cups.filter((x) => x.onHome).length;
    if (!c.onHome && n >= MAX_HOME) return say('홈에는 3개까지 보여요. 먼저 하나를 숨겨 주세요');
    if (c.onHome && n <= 1) return say('홈에는 컵이 하나 이상 있어야 해요');
    savePrefs({ cups: cups.map((x) => (x.id === c.id ? { ...x, onHome: !x.onHome } : x)) });
  }
  return (
    <>
      <div className="top"><h1>설정</h1></div>
      {ready && <div className="cols">
        <div>
          <section className="sec">
            <h2>하루 목표</h2>
            <div className="card"><Switch on={!!goal} onChange={(v) => savePrefs({ goal: v ? last : undefined })} title="목표 사용" note={goal ? '끄면 마신 양만 보여요' : '켜면 컵에 목표선이 생겨요'} />{goal && <Goal goal={goal} />}</div>
          </section>
          <section className="sec" id="cups">
            <div className="hd"><h2>내 컵</h2>{cups.length < MAX_CUPS ? <button className="lnk" onClick={() => setCup('new')}>컵 추가</button> : <span className="mute">6개까지</span>}</div>
            <div className="card div pad">
              {cups.map((c) => <div className="cuprow" key={c.id}><button onClick={() => setCup(c)} aria-label={`${c.name} ${num(c.amountMl)}밀리리터 고치기`}><b>{c.name}</b> <span className="mute">{num(c.amountMl)}ml</span></button><button className={c.onHome ? 'lnk' : 'lnk off'} aria-pressed={c.onHome} aria-label={`${c.name} 홈에 보이기`} onClick={() => toggleHome(c)}>{c.onHome ? '홈에 보임' : '홈에 숨김'}</button></div>)}
            </div>
          </section>
        </div>
        <div>
          <section className="sec">
            <h2>화면 밝기</h2>
            <div className="card chips" role="group" aria-label="화면 밝기">{LOOKS.map(([k, t]) => <button key={k} aria-pressed={look === k} onClick={() => savePrefs({ look: k })}>{t}</button>)}</div>
          </section>
          <section className="sec">
            <h2>카페인 음료</h2>
            <div className="card">
              <Switch on={caffeine.length > 0} onChange={(v) => savePrefs({ caffeine: v ? DEFAULT_CAFFEINE : [] })} title="따로 보기" note="기록에 표시하고 잔 수를 세요" />
              {caffeine.length > 0 && <><p className="f">카페인으로 셀 음료</p><div className="chips" role="group" aria-label="카페인으로 셀 음료">{CAFFEINE.map((d) => <button key={d} aria-pressed={caffeine.includes(d)} onClick={() => savePrefs({ caffeine: CAFFEINE.filter((x) => (x === d) !== caffeine.includes(x)) })}>{d}</button>)}</div><p className="mute caf">보리차처럼 카페인이 없는 차를 주로 마시면 ‘차’를 빼 주세요.</p></>}
            </div>
          </section>
          <Install />
          <section className="sec">
            <h2>내 기록</h2>
            <div className="card"><p className="mute gap">기록 {num(entries.length)}개가 이 기기에만 저장돼 있어요. 브라우저 데이터를 지우면 함께 사라져요.</p><button className="btn bad" disabled={!entries.length} onClick={() => setAsking(true)}>모든 기록 지우기</button></div>
          </section>
        </div>
      </div>}
      {cup && <CupSheet cup={cup === 'new' ? undefined : cup} onClose={() => setCup(null)} />}
      {asking && <Sheet title="모든 기록을 지울까요?" onClose={() => setAsking(false)}><p className="gap">기록 {num(entries.length)}개가 지워져요. 컵과 목표는 남아요.</p><div className="row2"><button className="btn sub" autoFocus onClick={() => setAsking(false)}>취소</button><button className="btn bad" onClick={() => { setAsking(false); wipe(); }}>모두 지우기</button></div></Sheet>}
    </>
  );
}
