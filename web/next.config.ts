import type { NextConfig } from 'next';
// 창(Sheet)이 열릴 때 뒤로 가기 기록을 하나 쌓기 때문에 개발 중 이중 실행을 끈다
const config: NextConfig = { reactStrictMode: false,
  // 알림 서버(Supabase 함수)를 같은 주소로 부른다
  rewrites: async () => [{ source: '/api/push', destination: 'https://vvnbwfkmjaxgwjfrrbvk.supabase.co/functions/v1/mul-push' }],
  headers: async () => [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] }],
};
export default config;
