import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/static/pretendard-dynamic-subset.css';
import './globals.css';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: { default: '물한잔', template: '%s | 물한잔' }, description: '마신 물을 한 번 눌러 기록하고 오늘 얼마나 마셨는지 보는 앱' };
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F4F8FB' }, { media: '(prefers-color-scheme: dark)', color: '#0B1D2A' }],
};
// 고른 밝기를 첫 화면 전에 입혀 흰 화면이 번쩍이지 않게 한다
const LOOK = "try{var l=localStorage.getItem('look');if(l=='dark'||l=='light')document.documentElement.dataset.look=l}catch(e){}";
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="ko" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: LOOK }} /></head><body><Shell>{children}</Shell></body></html>;
}
