'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { EntrySheet } from './EntrySheet';
import { Icon, Logo } from './ui';
import { boot, hush, useStore } from '@/lib/store';

const TABS = [['/', 'home', '홈'], ['/log', 'log', '기록'], null, ['/stats', 'stats', '통계'], ['/settings', 'settings', '설정']] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { toast, broken } = useStore();
  const [adding, setAdding] = useState(false);
  useEffect(boot, []);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(async (r) => {
      await document.fonts.ready;
      const paths = performance.getEntriesByType('resource').map((e) => new URL(e.name)).filter((u) => u.origin === location.origin).map((u) => u.pathname);
      r.active?.postMessage({ type: 'open', paths });
    }).catch(() => { /* 담아 두지 못해도 인터넷이 있으면 그대로 쓸 수 있다 */ });
  }, []);
  return (
    <div id="app">
      <nav aria-label="메뉴">
        <div className="brand"><Logo size={36} />물한잔</div>
        {TABS.map((t) => t
          ? <Link key={t[0]} href={t[0]} aria-current={path === t[0] ? 'page' : undefined}><Icon name={t[1]} />{t[2]}</Link>
          : <button key="add" className="plus" onClick={() => { hush(); setAdding(true); }}><i><Icon name="plus" /></i>추가</button>)}
      </nav>
      <main>
        {broken && <p className="card warn" role="alert">이 브라우저에서는 기록을 저장할 수 없어요. 비공개(시크릿) 창이라면 일반 창에서 열어 주세요.</p>}
        {children}
      </main>
      <div role="status" aria-live="polite">
        {toast && <div className="toast" key={toast.id}><span>{toast.text}</span>{toast.undo && <button onClick={() => { const u = toast.undo!; hush(); u(); }}>되돌리기</button>}</div>}
      </div>
      {adding && <EntrySheet onClose={() => setAdding(false)} />}
    </div>
  );
}
