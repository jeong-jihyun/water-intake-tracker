import { b, btn, go, p, sheet, shot } from './lib.mjs';

const sum = p.locator('.big').first();
const toast = p.locator('.toast');

await go('/settings');
await shot('맨 위 ‘목표 사용’ 스위치 ①을 누르세요', [[1, p.getByRole('switch', { name: '목표 사용' }).locator('i')]]);
await p.getByRole('switch', { name: '목표 사용' }).click(); await p.fill('#goal', '50'); await p.locator('h1').first().click();
await shot('숫자 칸 ②에 50을 넣고 빈 곳을 누르면 안내가 나와요', [[2, p.locator('#goal')], ['보기', p.locator('#goal-err')]]);
await p.fill('#goal', '1500'); await p.locator('h1').first().click();
await shot('②를 1500으로 고치고, 맨 아래 ‘홈’ ③을 누르세요', [[2, p.locator('#goal')], [3, p.getByRole('link', { name: '홈', exact: true })]]);
await go('/'); await shot('컵에 목표선, 숫자 아래에 남은 양이 보여요', [['보기', p.locator('.left')]]);
await sheet('테스트1_목표 정하기', '테스트 1. 목표 정하기');

await shot('‘500ml 텀블러’ ①을 목표를 넘을 때까지 누르세요', [[1, btn('텀블러 500밀리리터 기록')]]);
for (let i = 0; i < 3; i++) { await btn('텀블러 500밀리리터 기록').click(); await p.waitForTimeout(200); }
await shot('목표를 채웠다는 글이 나와요. 5초 안에 ‘되돌리기’ ②를 누르세요', [['보기', p.locator('.left')], [2, btn('되돌리기')]]);
await btn('되돌리기').click(); await shot('마지막 한 잔이 빠지고 남은 양이 다시 나와요', [['보기', p.locator('.left')]]);
await sheet('테스트2_목표 채우기', '테스트 2. 목표 채우기');

await go('/settings#cups');
await shot('‘내 컵’ 오른쪽 ‘컵 추가’ ①을 누르세요', [[1, btn('컵 추가')]]);
await btn('컵 추가').click(); await p.fill('#cup-name', '회사 머그'); await p.fill('#cup-ml', '300');
await shot('이름 ②, 양 ③을 넣고 ‘저장’ ④를 누르세요', [[2, p.locator('#cup-name')], [3, p.locator('#cup-ml')], [4, btn('저장')]]);
await btn('저장').click(); await btn('회사 머그 홈에 보이기').click();
await shot('회사 머그의 ‘홈에 숨김’ ⑤를 누르면 3개까지라는 안내가 나와요', [[5, btn('회사 머그 홈에 보이기')], ['보기', toast]]);
await shot('종이컵의 ‘홈에 보임’ ⑥을 눌러 숨기고, ⑤를 다시 누르세요', [[6, btn('종이컵 홈에 보이기')], [5, btn('회사 머그 홈에 보이기')]]);
await btn('종이컵 홈에 보이기').click(); await btn('회사 머그 홈에 보이기').click(); await p.waitForTimeout(300);
await go('/'); await shot('홈의 컵 버튼에 회사 머그가 나와요', [['보기', p.locator('.quick')]]);
await sheet('테스트3_내 컵 바꾸기', '테스트 3. 내 컵 바꾸기');

await shot('맨 아래 가운데 ‘추가’ ①을 누르세요', [[1, btn('추가').locator('i')]]);
await btn('추가').click(); await btn('커피').click();
await shot('‘커피’ ②를 고르고 ‘기록하기’ ③을 누르세요', [[2, btn('커피')], [3, btn('기록하기')]]);
await btn('기록하기').click(); await p.locator('.caf').waitFor();
await p.locator('.toast').waitFor({ state: 'detached', timeout: 8000 });
await shot('아래로 내리면 기록에 ‘카페인’ 표시와 잔 수가 보여요', [['보기', p.locator('.caf')]]);
await go('/settings'); await shot('설정의 ‘카페인 음료’에서 ‘커피’ ④를 눌러 빼세요', [[4, btn('커피')]]);
await btn('커피').click(); await p.waitForTimeout(300); await go('/'); await p.locator('.list').scrollIntoViewIfNeeded();
await shot('홈의 기록에서 ‘카페인’ 표시가 사라져요', [['보기', p.locator('.ent').first()]]);
await go('/settings'); await btn('커피').click(); await p.waitForTimeout(300);
await sheet('테스트4_카페인 따로 보기', '테스트 4. 카페인 따로 보기');

const y = new Date(Date.now() + 9 * 3600e3 - 86400e3).toISOString().slice(0, 10);
await go('/stats'); await shot('맨 아래 가운데 ‘추가’ ①을 누르세요', [[1, btn('추가').locator('i')]]);
await btn('추가').click(); await p.fill('#date', y);
await shot('‘날짜’ ②를 어제로 바꾸고 ‘기록하기’ ③을 누르세요', [[2, p.locator('#date')], [3, btn('기록하기')]]);
await btn('기록하기').click(); await p.locator('dialog').waitFor({ state: 'detached' }); await p.locator('.toast').waitFor({ state: 'detached', timeout: 8000 });
await shot('어제와 오늘 막대가 보여요. 오른쪽 위 ‘한 달’ ④를 누르세요', [[4, btn('한 달')], ['보기', p.locator('.nums')]]);
await btn('한 달').click(); const cell = btn(new RegExp(`${Number(y.slice(5, 7))}월 ${Number(y.slice(8))}일`)); await cell.waitFor();
await shot('달력에서 어제 날짜 ⑤를 누르세요', [[5, cell]]);
await cell.click(); await p.waitForURL('**/log?d=*'); await shot('어제 기록 화면이 열려요', [['보기', p.locator('.day b')]]);
await sheet('테스트5_통계 보기', '테스트 5. 통계 보기');

await go('/settings'); await shot('‘화면 밝기’에서 ‘어둡게’ ①을 누르세요', [[1, btn('어둡게')]]);
await btn('어둡게').click(); await p.waitForTimeout(300); await go('/'); await shot('바로 어두워지고, 앱을 닫았다 열어도 그대로예요', [['보기', sum]]);
await sheet('테스트6_화면 밝기', '테스트 6. 화면 밝기');
await b.close();
