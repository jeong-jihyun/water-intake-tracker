// 4단계 검수 안내 사진. 알림 창은 폰이 그리는 화면이라 앱 안의 화면만 찍는다
import { fakeSub, stubPush } from '../fake-push.mjs';
import { b, btn, c, go, p, sheet, shot } from './lib.mjs';
await stubPush(c); await c.addInitScript(fakeSub); await c.grantPermissions(['notifications']);
const noon = new Date(); noon.setUTCHours(3, 0, 0, 0); await p.clock.install({ time: noon });
const sw = p.getByRole('switch', { name: /알림 받기/ });
await go('/settings#remind'); await shot('‘알림 받기’ ①을 누르고, 폰이 묻는 창에서 ‘허용’을 누르세요', [[1, sw]]);
await sw.click(); await p.getByText('알림을 켰어요').waitFor();
await shot('간격과 시간을 고를 수 있어요. 바로 아래에 다음 알림이 보여요', [['보기', p.getByText(/^다음 알림/)]]);
await shot('‘1분 뒤 시험 알림 받기’ ②를 누르세요', [[2, btn('1분 뒤 시험 알림 받기')]]);
await btn('1분 뒤 시험 알림 받기').click(); await p.getByText('앱을 닫고 기다려').waitFor();
await shot('이 글이 나오면 앱을 완전히 닫고 1~2분 기다리세요', [['보기', p.locator('.toast')]]);
await sheet('테스트1_알림_받기', '테스트 1. 앱을 닫고 알림 받기');
await p.waitForTimeout(5500);
await go('/'); await shot('지금 마신 양을 기억하고, 온 알림에서 ‘종이컵 200ml 마심’을 누르세요', [['보기', p.locator('.big').first()]]);
await btn('종이컵 200밀리리터 기록').click(); await p.getByText('오후 1:00').waitFor(); await p.waitForTimeout(5500);
await shot('앱을 열면 200ml가 더해지고 다음 알림이 한 시간 뒤로 밀려요', [['보기', p.locator('.next')]]);
await sheet('테스트2_알림에서_기록', '테스트 2. 알림에서 바로 기록');
await b.close();
