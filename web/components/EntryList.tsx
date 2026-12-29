'use client';
import { useState } from 'react';
import { Icon } from './ui';
import { EntrySheet } from './EntrySheet';
import { useStore } from '@/lib/store';
import { entryTime, hasCaffeine, num, timeLabel, total, type Entry } from '@/lib/sip';

export function EntryList({ list, empty }: { list: Entry[]; empty: string }) {
  const { caffeine } = useStore();
  const [open, setOpen] = useState<Entry | null>(null);
  const caf = list.filter((e) => hasCaffeine(e, caffeine));
  return (
    <>
      {list.length ? (
        <ul className="card list">
          {list.map((e) => (
            <li key={e.id}><button className="ent" onClick={() => setOpen(e)} aria-label={`${timeLabel(entryTime(e))} ${e.beverageType ?? '종류 없음'} ${num(e.amountMl)}밀리리터 고치기`}>
              <time>{timeLabel(entryTime(e))}</time><span>{e.beverageType ?? '종류 없음'}{hasCaffeine(e, caffeine) && <span className="tag">카페인</span>}</span><b>{num(e.amountMl)}ml</b><Icon name="next" />
            </button></li>
          ))}
        </ul>
      ) : <p className="card empty">{empty}</p>}
      {caf.length > 0 && <p className="mute caf">카페인 음료 {caf.length}잔 · {num(total(caf))}ml 포함</p>}
      {open && <EntrySheet entry={open} onClose={() => setOpen(null)} />}
    </>
  );
}
