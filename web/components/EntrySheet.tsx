'use client';
import { useState, type FormEvent } from 'react';
import { Sheet } from './ui';
import { addEntry, deleteEntry, editEntry, useStore } from '@/lib/store';
import { DRINKS, MAX_ML, MIN_ML, amountError, dayOf, dayLabel, entryDay, entryTime, num, stamp, timeLabel, timeOf, whenError, type Drink, type Entry } from '@/lib/sip';

const FAIL = '저장하지 못했어요. 다시 눌러 주세요';

/** 한 잔 추가와 기록 고치기. entry가 있으면 고치기 */
export function EntrySheet({ entry, day, onClose }: { entry?: Entry; day?: string; onClose: () => void }) {
  const { cups } = useStore();
  const [ml, setMl] = useState(String(entry?.amountMl ?? cups[1]?.amountMl ?? cups[0]?.amountMl ?? 200));
  const [drink, setDrink] = useState<Drink | undefined>(entry ? entry.beverageType : '물');
  const [today] = useState(() => dayOf(new Date()));
  const [date, setDate] = useState(entry ? entryDay(entry) : day ?? today);
  const [time, setTime] = useState(() => (entry ? entryTime(entry) : timeOf(new Date())));
  const [touched, setTouched] = useState(!!entry || (!!day && day !== today));
  const [err, setErr] = useState({ ml: '', when: '' });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const step = (n: number) => { setMl((v) => String(Math.min(MAX_ML, Math.max(MIN_ML, (Number(v) || 0) + n)))); setErr((e) => ({ ...e, ml: '' })); };
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const now = new Date();
    // 시간을 만지지 않았으면 창을 연 때가 아니라 저장하는 지금으로 적는다
    const at = touched ? `${date}T${time}` : stamp(now);
    const e = { ml: amountError(ml.trim() ? Number(ml) : NaN), when: touched ? whenError(date, time, now) : '' };
    setErr(e);
    if (e.ml) return document.getElementById('amount')?.focus();
    if (e.when) return document.getElementById('date')?.focus();
    setBusy(true);
    const d = { consumedAt: at, amountMl: Number(ml), beverageType: drink };
    const where = at.slice(0, 10) === dayOf(now) ? '' : `${dayLabel(at.slice(0, 10))}에 `;
    const ok = entry ? await editEntry(entry, d) : await addEntry(d, `${where}${num(d.amountMl)}ml 기록했어요`);
    setBusy(false);
    if (ok) onClose(); else setErr({ ml: '', when: FAIL });
  }

  // 창은 하나만 두고 안의 내용만 바꾼다 (창을 새로 열면 뒤로 가기 기록이 꼬인다)
  if (entry && asking) return (
    <Sheet title="이 기록을 지울까요?" onClose={onClose}>
      <p className="gap">{dayLabel(entryDay(entry))} {timeLabel(entryTime(entry))}, {num(entry.amountMl)}ml</p>
      <div className="row2">
        <button type="button" className="btn sub" autoFocus onClick={() => setAsking(false)}>취소</button>
        <button type="button" className="btn bad" onClick={async () => { if (await deleteEntry(entry)) onClose(); else setErr({ ml: '', when: FAIL }); }}>지우기</button>
      </div>
      <p className="err" role="alert">{err.when}</p>
    </Sheet>
  );
  return (
    <Sheet title={entry ? '기록 고치기' : '한 잔 추가'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="step">
          <button type="button" onClick={() => step(-50)} aria-label="50 줄이기">−</button>
          <input id="amount" type="number" inputMode="numeric" value={ml} onChange={(e) => { setMl(e.target.value); setErr({ ...err, ml: '' }); }} onFocus={(e) => e.target.select()} aria-label="마신 양 ml" aria-describedby="amount-err" />
          <button type="button" onClick={() => step(50)} aria-label="50 늘리기">+</button>
        </div>
        <p className="err" id="amount-err" role="alert">{err.ml}</p>
        <div className="chips" role="group" aria-label="컵">
          {cups.map((c) => <button type="button" key={c.id} aria-pressed={Number(ml) === c.amountMl} onClick={() => { setMl(String(c.amountMl)); setErr({ ...err, ml: '' }); }}>{c.name} {num(c.amountMl)}</button>)}
        </div>
        <p className="f" id="drink-l">무엇을 마셨나요? <span className="mute">안 골라도 돼요</span></p>
        <div className="chips" role="group" aria-labelledby="drink-l">
          {DRINKS.map((d) => <button type="button" key={d} aria-pressed={drink === d} onClick={() => setDrink(drink === d ? undefined : d)}>{d}</button>)}
        </div>
        <div className="row2">
          <div><label className="f" htmlFor="date">날짜</label><input id="date" type="date" max={today} value={date} onChange={(e) => { setDate(e.target.value); setTouched(true); }} aria-describedby="when-err" /></div>
          <div><label className="f" htmlFor="time">시간</label><input id="time" type="time" value={time} onChange={(e) => { setTime(e.target.value); setTouched(true); }} aria-describedby="when-err" /></div>
        </div>
        <p className="err" id="when-err" role="alert">{err.when}</p>
        <button className="btn" disabled={busy}>{entry ? '고친 내용 저장' : '기록하기'}</button>
        {entry && <button type="button" className="btn bad more" onClick={() => setAsking(true)}>이 기록 지우기</button>}
      </form>
    </Sheet>
  );
}
