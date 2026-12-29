'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cupScale, num } from '@/lib/sip';

const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', log: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', stats: 'M5 20v-7M12 20V5M19 20v-11',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4', plus: 'M12 5v14M5 12h14', next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18',
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

export const Logo = ({ size }: { size: number }) => (
  <svg className="logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" fill="#123B56" /><path d="M13 11h22l-3 27H16z" fill="#fff" /><path d="M15 24q4.500-3 9 0t9-.4L31.300 36H16.700z" fill="#3FA3C6" />
  </svg>
);

/** 컵 버튼 그림. 양이 많을수록 키가 커진다 */
export function CupIcon({ ml }: { ml: number }) {
  const h = Math.min(30, 14 + ml / 28), w = ml > 450 ? 17 : 22, y = 40 - h;
  return (
    <svg viewBox="0 0 46 46" aria-hidden="true">
      <path d={`M${23 - w / 2} ${y}h${w}l-2 ${h}h-${w - 4}z`} fill="var(--soft)" stroke="var(--pri)" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${23 - w / 2 + 1.6} ${y + h * 0.36}h${w - 3.2}l-1.400 ${h * 0.64 - 1.6}h-${w - 6}z`} fill="var(--w2)" />
      {ml > 250 && ml <= 450 && <path d={`M${23 + w / 2 - 1} ${y + 5}q8 0 6 7t-7 5`} fill="none" stroke="var(--pri)" strokeWidth="2" />}
    </svg>
  );
}

/** 홈의 눈금 컵. 마신 만큼 물이 차오른다 */
export function BigCup({ ml, goal }: { ml: number; goal?: number }) {
  const { top, marks } = cupScale(ml, goal);
  const y = (v: number) => Math.round((318 - 270 * Math.min(1, v / top)) * 10) / 10;
  const wave = `${'q30 -9 60 0t60 0'.repeat(4)}V700H-10z`;
  return (
    <svg className="cup" viewBox="0 0 256 340" role="img" aria-label={`오늘 ${num(ml)}밀리리터${goal ? `, 목표 ${num(goal)}밀리리터` : ''}`}>
      <defs>
        <clipPath id="cup-in"><path d="M22 34h156l-17 278q-1 10-11 10H50q-10 0-11-10z" /></clipPath>
        <linearGradient id="cup-water" x1="0" y1="0" x2="0" y2="280" gradientUnits="userSpaceOnUse"><stop stopColor="var(--w1)" /><stop offset="1" stopColor="var(--w2)" /></linearGradient>
      </defs>
      <ellipse cx="100" cy="326" rx="68" ry="7" fill="var(--glass)" opacity=".35" />
      <g clipPath="url(#cup-in)">
        <rect width="200" height="340" fill="var(--card)" />
        <g className="water" style={{ transform: `translateY(${ml ? y(ml) : 345}px)` }}>
          <path className="wave back" d={`M-10 -5 ${wave}`} fill="var(--w1)" opacity=".55" />
          <path className="wave" d={`M-10 2 ${wave}`} fill="url(#cup-water)" />
        </g>
        <path d="M36 40l15 268h12L50 40z" fill="#fff" opacity=".28" />
      </g>
      <path d="M16 28h168l-18 285q-1 14-16 14H50q-15 0-16-14z" fill="none" stroke="var(--glass)" strokeWidth="5" strokeLinejoin="round" />
      {marks.map((m) => <g key={m}><path d={`M176 ${y(m)}h16`} stroke="var(--glass)" strokeWidth="2" /><text x="198" y={y(m) + 7} fontSize="20" fill="var(--mute)">{num(m)}</text></g>)}
      {goal && <g fill="var(--ink)" fontSize="20" fontWeight="700"><path d={`M24 ${y(goal)}H192`} stroke="var(--ink)" strokeWidth="2.500" strokeDasharray="6 5" /><text x="198" y={y(goal) - 3}>목표</text><text x="198" y={y(goal) + 18}>{num(goal)}</text></g>}
    </svg>
  );
}

export function Switch({ on, onChange, title, note }: { on: boolean; onChange: (v: boolean) => void; title: string; note?: string }) {
  return <button type="button" className="sw" role="switch" aria-checked={on} onClick={() => onChange(!on)}><span><b>{title}</b>{note && <span className="mute">{note}</span>}</span><i /></button>;
}

/** 아래에서 올라오는 창. 폰의 뒤로 가기, Esc, 바깥 누르기로 닫힌다 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    history.pushState({ ...history.state, sheet: 1 }, '');
    const back = () => close.current();
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('popstate', back);
      if (history.state?.sheet) history.back();
    };
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClose={onClose}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="in">
        <div className="top"><h1 id={id} tabIndex={-1} autoFocus>{title}</h1><button type="button" className="icb" onClick={onClose} aria-label="닫기"><Icon name="close" /></button></div>
        {children}
      </div>
    </dialog>
  );
}
