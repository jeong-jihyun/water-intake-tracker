'use client';
import { useRef, useState } from 'react';
import { Sheet, Switch } from './ui';
import { MAX_BYTES, makeBackup, pickNew, readBackup, type Read } from '@/lib/backup';
import { markBackup, restore, say, useStore, wipe } from '@/lib/store';
import { dayLabel, dayOf, num } from '@/lib/sip';

export function Backup() {
  const { entries, cups, goal, caffeine, look, backupAt } = useStore();
  const pick = useRef<HTMLInputElement>(null);
  const [got, setGot] = useState<Read | null>(null);
  const [prefs, setPrefs] = useState(true);
  const [asking, setAsking] = useState(false);

  async function save() {
    const now = new Date();
    const name = `물한잔_백업_${dayOf(now)}.json`;
    const file = new File([JSON.stringify(makeBackup(entries, { cups, dailyGoalMl: goal, caffeine, look }, now))], name, { type: 'application/json' });
    // 아이폰에 설치한 앱은 내려받기 대신 공유 창에서 파일에 저장한다
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        return say('백업 파일을 만들지 못했어요. 다시 눌러 주세요');
      }
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    }
    await markBackup(now);
    say(`기록 ${num(entries.length)}개를 백업했어요`);
  }
  async function open(f?: File) {
    if (pick.current) pick.current.value = '';
    if (!f) return;
    if (f.size > MAX_BYTES) return say('5MB보다 큰 파일은 불러올 수 없어요');
    try { const b = readBackup(await f.text()); setPrefs(!entries.length); setGot(b); } catch (e) { say((e as Error).message); }
  }
  const fresh = got && pickNew(entries, got.entries);
  const count = fresh ? fresh.added.length + fresh.newer.length : 0;
  return (
    <section className="sec" id="backup">
      <h2>내 기록</h2>
      <div className="card">
        <p>기록 {num(entries.length)}개가 이 기기에만 있어요.</p>
        <p className="mute gap">폰을 바꾸거나 브라우저 데이터를 지우기 전에 백업해 주세요.<br /><span>마지막 백업: {backupAt ? dayLabel(dayOf(new Date(backupAt))) : '없음'}</span></p>
        <div className="row2">
          <button className="btn sub" disabled={!entries.length} onClick={save}>백업 만들기</button>
          <button className="btn sub" onClick={() => pick.current?.click()}>불러오기</button>
        </div>
        <input ref={pick} id="backup-file" type="file" accept=".json,application/json" hidden onChange={(e) => open(e.target.files?.[0])} />
        <button className="btn bad more" disabled={!entries.length} onClick={() => setAsking(true)}>모든 기록 지우기</button>
      </div>
      {got && (
        <Sheet title="백업을 불러올까요?" onClose={() => setGot(null)}>
          <p>{got.savedAt && `${dayLabel(dayOf(new Date(got.savedAt)))}에 만든 백업이에요. `}기록 {num(got.entries.length)}개 가운데 <b>새로 넣을 것은 {num(count)}개</b>예요.</p>
          <p className="mute caf">지금 있는 기록은 그대로 남고, 같은 기록은 한 번만 들어가요.{got.skipped > 0 && ` 모양이 틀린 ${num(got.skipped)}개는 건너뛰어요.`}</p>
          <div className="gapt"><Switch on={prefs} onChange={setPrefs} title="컵과 목표도 백업대로 바꾸기" note="카페인 음료와 화면 밝기도 함께 바뀌어요" /></div>
          <button className="btn more" disabled={!count && !prefs} onClick={async () => { const b = got; if (await restore(b, prefs)) setGot(null); }}>불러오기</button>
        </Sheet>
      )}
      {asking && (
        <Sheet title="모든 기록을 지울까요?" onClose={() => setAsking(false)}>
          <p className="gap">기록 {num(entries.length)}개가 지워져요. 컵과 목표는 남아요.</p>
          <div className="row2"><button className="btn sub" autoFocus onClick={() => setAsking(false)}>취소</button><button className="btn bad" onClick={() => { setAsking(false); wipe(); }}>모두 지우기</button></div>
        </Sheet>
      )}
    </section>
  );
}
