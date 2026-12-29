// 3단계 검수 안내 사진. 설치 창과 아이콘 메뉴는 폰이 그리는 화면이라 앱 안의 화면만 찍는다
import { b, btn, c, go, p, sheet, shot } from './lib.mjs';

// 안드로이드 크롬처럼 설치할 수 있는 상태로 만든다
await c.addInitScript(() => { window.__install = { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) }; });
await go('/settings#install');
await p.getByText('인터넷 없이 쓸 준비가 됐어요').waitFor({ timeout: 25000 });
await shot('‘홈 화면에 설치’에서 ‘설치하기’ ①을 누르고, 폰이 띄우는 창에서 ‘설치’를 누르세요', [[1, btn('설치하기')]]);
await btn('설치하기').click();
await shot('설치했다는 글로 바뀌어요. 홈 화면에 ‘물한잔’ 아이콘이 생겼는지 보세요', [['보기', p.locator('#install .card p').first()]]);
await sheet('테스트1_설치하기', '테스트 1. 홈 화면에 설치하기');

await p.waitForTimeout(5500);
await shot('설치 칸 맨 아래에 ‘인터넷 없이 쓸 준비가 됐어요’가 보이면 비행기 모드를 켜세요', [['보기', p.locator('.net')]]);
await p.waitForTimeout(1500); await c.setOffline(true);
await go('/'); await shot('앱을 완전히 닫았다 다시 열고 ‘350ml 머그’ ①을 누르세요', [[1, btn('머그 350밀리리터 기록')]]);
await btn('머그 350밀리리터 기록').click(); await shot('인터넷이 없어도 기록돼요', [['보기', p.locator('.big').first()]]);
await p.getByRole('link', { name: '통계', exact: true }).click(); await p.locator('.nums').waitFor();
await shot('맨 아래 ‘통계’ ②도 열려요. 확인했으면 비행기 모드를 끄세요', [[2, p.getByRole('link', { name: '통계', exact: true })], ['보기', p.locator('.nums')]]);
await c.setOffline(false);
await sheet('테스트2_인터넷_없이_쓰기', '테스트 2. 인터넷 없이 쓰기');

await go('/'); await shot('지금 마신 양을 기억하고 앱을 닫으세요. 홈 화면의 ‘물한잔’ 아이콘을 길게 눌러 ‘500ml 기록’을 고르세요', [['보기', p.locator('.big').first()]]);
await go('/?ml=500'); await shot('앱이 열리면서 500ml가 바로 더해져요', [['보기', p.locator('.toast')]]);
await sheet('테스트3_아이콘_길게_눌러_기록', '테스트 3. 아이콘 길게 눌러 기록');
await b.close();
