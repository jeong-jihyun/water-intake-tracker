'use client';
import { useEffect, useRef, useState } from 'react';
import { Switch } from './ui';
import { pushKey, subscribe } from '@/lib/push';
import { savePrefs, say, setSnooze, useNow, useStore } from '@/lib/store';
import { EVERY, reminderTimes, whenLabel, windowError } from '@/lib/sip';

type Can = 'yes' | 'no' | 'ios' | 'denied';
function can(): Can {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) return ios ? 'ios' : 'no';
  return Notification.permission === 'denied' ? 'denied' : 'yes';
}

export function Remind() {
  const { entries, reminder: r, goal, snooze, late } = useStore();
  const now = useNow();
  const [able, setAble] = useState<Can | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const start = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLInputElement>(null);
  useEffect(() => { const c = can(); setAble(c); if (c === 'yes') pushKey().catch(() => {}); }, [now]);
  if (!able || !now) return null;

  async function toggle(on: boolean) {
    if (!on) { await savePrefs({ reminder: { ...r, on } }); return; }
    if (busy) return;
    setBusy(true);
    try {
      const p = await Notification.requestPermission();
      setAble(can());
      if (p !== 'granted') { say('알림을 허용해야 켤 수 있어요'); return; }
      await subscribe(await navigator.serviceWorker.ready);
      if (await savePrefs({ reminder: { ...r, on } })) say('알림을 켰어요');
    } catch { say('알림을 켜지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); } finally { setBusy(false); }
  }
  function times() {
    const s = start.current!.value, e = end.current!.value;
    const bad = windowError(s, e);
    setErr(bad);
    if (!bad) savePrefs({ reminder: { ...r, start: s, end: e } });
  }
  async function test() {
    setBusy(true);
    const ok = await setSnooze(new Date(Date.now() + 60_000));
    setBusy(false);
    say(ok ? '1~2분 뒤에 알림이 와요. 앱을 닫고 기다려 보세요' : '알림 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요');
  }
  const next = reminderTimes(entries, r, now, goal, snooze ? new Date(snooze) : undefined)[0];
  return (
    <section className="sec" id="remind">
      <h2>마시기 알림</h2>
      <div className="card">
        {able === 'ios' ? <p>아이폰은 <a className="in-link" href="#install">홈 화면에 설치</a>한 앱에서 알림을 켤 수 있어요.</p>
          : able === 'no' ? <p>이 브라우저는 알림을 받을 수 없어요. 크롬이나 엣지, 사파리에서 열어 주세요.</p>
          : <Switch on={r.on && able === 'yes'} onChange={toggle} title="알림 받기" note="앱을 닫아도 와요" />}
        {able === 'denied' && <p className="err">알림이 막혀 있어요. 주소창 왼쪽 아이콘이나 폰 설정의 앱 알림에서 물한잔을 허용해 주세요.</p>}
        {r.on && able === 'yes' && (
          <>
            <p className="f" id="every-l">마지막으로 마신 뒤</p>
            <div className="chips" role="group" aria-labelledby="every-l">{EVERY.map(([v, t]) => <button key={v} aria-pressed={r.everyMin === v} onClick={() => savePrefs({ reminder: { ...r, everyMin: v } })}>{t}</button>)}</div>
            <div className="row2">
              <div><label className="f" htmlFor="r-start">시작</label><input id="r-start" type="time" ref={start} defaultValue={r.start} onChange={times} aria-describedby="r-err" /></div>
              <div><label className="f" htmlFor="r-end">끝</label><input id="r-end" type="time" ref={end} defaultValue={r.end} onChange={times} aria-describedby="r-err" /></div>
            </div>
            <p className="err" id="r-err" role="alert">{err}</p>
            {goal && <Switch on={r.rest} onChange={(rest) => savePrefs({ reminder: { ...r, rest } })} title="목표를 채우면 그날은 쉬기" />}
            <p className="gapt">다음 알림 <b>{next ? whenLabel(next, now) : '없음'}</b></p>
            {late && <p className="err">알림 서버에 연결하지 못했어요. 인터넷이 이어지면 다시 맞출게요.</p>}
            <button className="btn sub gapt" disabled={busy} onClick={test}>1분 뒤 시험 알림 받기</button>
            <p className="mute caf">마시면 그때부터 다시 세요. 7일 동안 앱을 열지 않으면 알림이 멈춰요. 서버에는 알림 주소와 보낼 시각만 저장돼요.</p>
          </>
        )}
      </div>
    </section>
  );
}
