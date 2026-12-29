'use client';
import { useState, type FormEvent } from 'react';
import { Sheet } from './ui';
import { newId, removeCup, savePrefs, useStore } from '@/lib/store';
import { MAX_HOME, amountError, cupNameError, type Cup } from '@/lib/sip';

export function CupSheet({ cup, onClose }: { cup?: Cup; onClose: () => void }) {
  const { cups } = useStore();
  const [name, setName] = useState(cup?.name ?? '');
  const [ml, setMl] = useState(cup ? String(cup.amountMl) : '');
  const [err, setErr] = useState('');
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const amountMl = ml.trim() ? Number(ml) : NaN;
    const e = cupNameError(name) || amountError(amountMl);
    if (e) { setErr(e); document.getElementById(cupNameError(name) ? 'cup-name' : 'cup-ml')?.focus(); return; }
    const next = { name: name.trim(), amountMl };
    const ok = await savePrefs({
      cups: cup ? cups.map((c) => (c.id === cup.id ? { ...c, ...next } : c))
        : [...cups, { id: newId(), ...next, onHome: cups.filter((c) => c.onHome).length < MAX_HOME }],
    });
    if (ok) onClose(); else setErr('저장하지 못했어요. 다시 눌러 주세요');
  }
  return (
    <Sheet title={cup ? '컵 고치기' : '컵 추가'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label className="f" htmlFor="cup-name">이름</label>
        <input id="cup-name" type="text" maxLength={10} placeholder="예: 회사 머그" value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} aria-describedby="cup-err" />
        <label className="f" htmlFor="cup-ml">양 (ml)</label>
        <input id="cup-ml" type="number" inputMode="numeric" placeholder="예: 300" value={ml} onChange={(e) => { setMl(e.target.value); setErr(''); }} aria-describedby="cup-err" />
        <p className="err" id="cup-err" role="alert">{err}</p>
        <button className="btn">저장</button>
        {cup && cups.length > 1 && <button type="button" className="btn bad more" onClick={() => { onClose(); removeCup(cup.id); }}>이 컵 지우기</button>}
      </form>
    </Sheet>
  );
}
