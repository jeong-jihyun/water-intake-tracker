'use client';
import { useState } from 'react';
import { Icon } from './ui';
import { EntrySheet } from './EntrySheet';
import { entryTime, num, timeLabel, type Entry } from '@/lib/sip';

export function EntryList({ list, empty }: { list: Entry[]; empty: string }) {
  const [open, setOpen] = useState<Entry | null>(null);
  return (
    <>
      {list.length ? (
        <ul className="card list">
          {list.map((e) => (
            <li key={e.id}><button className="ent" onClick={() => setOpen(e)} aria-label={`${timeLabel(entryTime(e))} ${e.beverageType ?? '종류 없음'} ${num(e.amountMl)}밀리리터 고치기`}>
              <time>{timeLabel(entryTime(e))}</time><span>{e.beverageType ?? '종류 없음'}</span><b>{num(e.amountMl)}ml</b><Icon name="next" />
            </button></li>
          ))}
        </ul>
      ) : <p className="card empty">{empty}</p>}
      {open && <EntrySheet entry={open} onClose={() => setOpen(null)} />}
    </>
  );
}
