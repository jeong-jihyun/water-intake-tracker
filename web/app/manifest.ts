import type { MetadataRoute } from 'next';
import { SHORTCUT_ML } from '@/lib/sip';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: '물한잔', short_name: '물한잔', description: '마신 물을 한 번 눌러 기록하는 앱', lang: 'ko', dir: 'ltr',
    start_url: '/', scope: '/', display: 'standalone', background_color: '#F4F8FB', theme_color: '#F4F8FB', categories: ['lifestyle', 'health'],
    launch_handler: { client_mode: 'navigate-existing' },
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // 아이콘을 길게 누르면 나오는 메뉴. 폰이 설치할 때 정해지므로 내 컵 이름 대신 양으로 적는다
    shortcuts: SHORTCUT_ML.map((ml) => ({ name: `${ml}ml 기록`, url: `/?ml=${ml}`, icons: [{ src: '/shortcut-96.png', sizes: '96x96', type: 'image/png' }] })),
  };
}
