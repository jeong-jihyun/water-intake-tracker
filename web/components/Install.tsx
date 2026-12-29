'use client';
import { useEffect, useState } from 'react';
import { say } from '@/lib/store';

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global { interface Window { __install?: Prompt | null } }
type Kind = 'installed' | 'done' | 'ready' | 'inapp' | 'ios' | 'android' | 'desktop';

function look(): Kind {
  const ua = navigator.userAgent;
  if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return 'installed';
  if (/KAKAOTALK|NAVER\(|Line\/|Instagram|FBAN|FBAV|DaumApps|; wv\)/i.test(ua)) return 'inapp';
  if (window.__install) return 'ready';
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua))) return 'ios';
  return /Android/.test(ua) ? 'android' : 'desktop';
}
const TEXT: Record<Kind, string> = {
  installed: '설치한 앱으로 쓰고 있어요.',
  done: '설치했어요. 이제 홈 화면의 물한잔 아이콘으로 열어 주세요.',
  ready: '설치하면 홈 화면에서 앱처럼 바로 열려요.',
  inapp: '지금은 다른 앱 안에서 열려 있어요. 메뉴에서 ‘다른 브라우저로 열기’를 눌러 크롬이나 사파리로 연 뒤 설치해 주세요.',
  ios: '',
  android: '브라우저 메뉴(⋮)에서 ‘홈 화면에 추가’나 ‘앱 설치’를 눌러 주세요. 이미 설치했다면 홈 화면의 아이콘으로 열면 돼요.',
  desktop: '크롬이나 엣지 주소창 오른쪽의 설치 아이콘을 눌러 주세요.',
};

export function Install() {
  const [kind, setKind] = useState<Kind | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const see = () => setKind(look());
    see();
    window.addEventListener('installready', see);
    const done = () => setKind('done');
    window.addEventListener('appinstalled', done);
    let stop = false;
    // 담아 두기는 첫 화면이 뜬 뒤에 끝나므로 잠시 지켜본다
    (async () => {
      if (!('serviceWorker' in navigator) || !('caches' in window)) return;
      for (let i = 0; i < 20 && !stop; i++) {
        if (navigator.serviceWorker.controller && (await caches.match('/settings').catch(() => undefined))) { if (!stop) setOffline(true); return; }
        await new Promise((ok) => setTimeout(ok, 1000));
      }
    })();
    return () => { stop = true; window.removeEventListener('installready', see); window.removeEventListener('appinstalled', done); };
  }, []);
  async function install() {
    const e = window.__install;
    if (!e) return setKind(look());
    window.__install = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome !== 'accepted') return setKind(look());
    say('설치를 시작했어요. 잠시 뒤 홈 화면을 확인해 주세요');
    setKind('done');
  }
  if (!kind) return null;
  return (
    <section className="sec" id="install">
      <h2>홈 화면에 설치</h2>
      <div className="card">
        {kind === 'ios' ? <ol className="how"><li>사파리 아래쪽 <b>공유</b> 버튼(네모에 위 화살표)을 눌러요.</li><li>목록을 올려 <b>홈 화면에 추가</b>를 눌러요.</li><li>오른쪽 위 <b>추가</b>를 눌러요.</li></ol> : <p>{TEXT[kind]}</p>}
        {kind === 'ios' && <p className="mute caf">아이폰은 설치한 앱의 기록이 사파리와 따로 저장돼요. 먼저 설치한 뒤 그 앱에서 기록해 주세요.</p>}
        {kind === 'ready' && <button className="btn gapt" onClick={install}>설치하기</button>}
        {(kind === 'installed' || kind === 'done' || kind === 'ready' || kind === 'android') && <p className="mute caf">안드로이드에서는 설치한 앱 아이콘을 길게 누르면 200·350·500ml를 바로 기록할 수 있어요.</p>}
        <p className={offline ? 'net ok' : 'net mute'} role="status">{offline ? '인터넷 없이 쓸 준비가 됐어요' : '인터넷 없이 쓸 준비를 하고 있어요'}</p>
      </div>
    </section>
  );
}
