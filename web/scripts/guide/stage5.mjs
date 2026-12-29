// 5단계 검수 안내 사진
import { stubPush } from '../fake-push.mjs';
import { b, btn, c, go, p, sheet, shot } from './lib.mjs';
await stubPush(c);
await go('/'); await btn('머그 350밀리리터 기록').click(); await btn('종이컵 200밀리리터 기록').click(); await p.waitForTimeout(5500);
await go('/settings#backup');
await shot('설정 맨 아래 ‘백업 만들기’ ①을 누르고, 폰의 공유 창에서 파일이나 드라이브에 저장하세요', [[1, btn('백업 만들기')]]);
const [d] = await Promise.all([p.waitForEvent('download'), btn('백업 만들기').click()]); const file = await d.path();
await shot('마지막 백업에 오늘 날짜가 나와요', [['보기', p.locator('#backup span')]]);
await p.waitForTimeout(5500);
await btn('모든 기록 지우기').click(); await btn('모두 지우기').click(); await p.waitForTimeout(5500);
await shot('다른 폰이나 다른 브라우저에서 ‘불러오기’ ②를 누르고 저장한 파일을 고르세요', [[2, btn('불러오기')]]);
await p.locator('#backup-file').setInputFiles({ name: '백업.json', mimeType: 'application/json', buffer: await (await import('node:fs/promises')).readFile(file) });
const dlg = p.getByRole('dialog'); await dlg.waitFor();
await shot('새로 넣을 개수를 보고 ‘불러오기’ ③을 누르세요', [[3, dlg.getByRole('button', { name: '불러오기' })]]);
await dlg.getByRole('button', { name: '불러오기' }).click(); await p.getByText('기록 2개를 불러왔어요').waitFor();
await shot('불러왔다는 글이 나와요. 5초 안에 ‘되돌리기’도 할 수 있어요', [['보기', p.locator('.toast')]]);
await sheet('테스트3_백업과_불러오기', '테스트 3. 백업하고 불러오기');
await b.close();
