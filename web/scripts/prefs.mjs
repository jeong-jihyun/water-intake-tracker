// 2단계 점검: 목표, 내 컵, 카페인, 밝기, 통계. 먼저 npm run build && npx next start
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { stubPush } from './fake-push.mjs';
const base = process.argv[2] ?? 'http://localhost:3000';
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
await stubPush(c);
const p = await c.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.clock.install({ time: new Date('2026-12-29T18:30:00+09:00') });
await p.goto(`${base}/settings`);
const btn = (n, o) => p.getByRole('button', { name: n, ...o });
const sw = (n) => p.getByRole('switch', { name: n });
const tab = async (n) => { await p.getByRole('link', { name: n, exact: true }).click(); await p.getByRole('link', { name: n, exact: true, current: 'page' }).waitFor(); };
const see = async (t) => { await p.getByText(t).first().waitFor({ timeout: 5000 }).catch(() => assert.fail(`안 보임: ${t}`)); };
const ok = (t) => console.log('확인:', t);

await sw('목표 사용').click(); await btn('100 늘리기').click(); await btn('100 늘리기').click();
await p.waitForFunction(() => document.querySelector('#goal').value === '2200');
await p.fill('#goal', '50'); await p.locator('#goal').blur(); await see('100ml에서 10,000ml');
await p.fill('#goal', '1500'); await sw('따로 보기').click(); await p.waitForTimeout(300);
await p.reload(); assert.equal(await p.inputValue('#goal'), '1500'); assert.equal(await sw('따로 보기').getAttribute('aria-checked'), 'false'); ok('목표와 스위치를 잇달아 바꿔도 둘 다 남음');
await sw('따로 보기').click();
await sw('목표 사용').click(); await p.locator('#goal').waitFor({ state: 'detached' }); await sw('목표 사용').click(); assert.equal(await p.inputValue('#goal'), '1500'); ok('목표를 껐다 켜면 쓰던 값');

await btn('컵 추가').click(); await btn('저장').click(); await see('컵 이름을');
await p.fill('#cup-name', '등산 물병'); await p.fill('#cup-ml', '3000'); await btn('저장').click(); await see('50ml에서');
await p.fill('#cup-ml', '750'); await btn('저장').click(); await see('홈에 숨김');
await btn('등산 물병 홈에 보이기').click(); await see('홈에는 3개까지');
await btn('종이컵 홈에 보이기').click(); await btn('등산 물병 홈에 보이기').click(); ok('컵 추가와 홈 3개 제한');
await btn('머그 350밀리리터 고치기').click(); await p.fill('#cup-ml', '300'); await btn('저장').click(); await see('300ml');
await btn('종이컵 200밀리리터 고치기').click(); await btn('이 컵 지우기').click(); await see('컵을 지웠어요'); await btn('되돌리기').click(); await btn('종이컵 200밀리리터 고치기').waitFor(); ok('컵 고치기, 지우기, 되돌리기');

await tab('홈'); await see('목표까지 1,500ml'); await btn('등산 물병 750밀리리터 기록').click(); await see('목표까지 750ml');
await btn('등산 물병 750밀리리터 기록').click(); await see('750ml 기록, 오늘 목표를 채웠어요'); await see('오늘 목표를 채웠어요'); ok('목표 채움 안내');
await btn('추가').click(); await btn('커피').click(); await btn('기록하기').click(); await see('카페인 음료 1잔 · 300ml 포함'); ok('카페인 표시');
for (const d of ['2026-12-28', '2026-12-27', '2026-11-30']) { await btn('추가').click(); await p.fill('#date', d); await p.fill('#time', '10:00'); await p.fill('#amount', '1600'); await btn('차').click(); await btn('기록하기').click(); await p.locator('dialog').waitFor({ state: 'detached' }); }

await tab('통계'); await see('3일 이어서'); assert.deepEqual(await p.locator('.nums b').allTextContents(), ['1,667', '3일', '3일']); ok('7일 평균과 이어 채운 날');
await btn('한 달').click(); await see('2026년 12월'); await btn('지난달').click(); await see('2026년 11월'); assert.ok(await btn('지난달').isDisabled());
assert.deepEqual(await p.locator('.nums b').allTextContents(), ['1,600', '1일', '1일']);
await btn(/11월 30일.*목표 채움/).click(); await p.waitForURL('**/log?d=2026-11-30'); await see('1번 기록'); await p.goBack(); await see('2026년 11월'); ok('한 달 보기에서 날짜로 갔다가 돌아오기');

await tab('설정'); await btn('어둡게').click(); await p.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(11, 29, 42)');
await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => document.body); assert.equal(await p.evaluate(() => document.documentElement.dataset.look), 'dark');
assert.equal(await p.evaluate(() => document.querySelector('meta[name=theme-color]').content.length), 7);
await btn('밝게').click(); await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(244, 248, 251)'); ok('밝기를 고르면 폰 설정보다 우선');
await btn('기기 설정대로').click(); await p.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(11, 29, 42)');
await btn('모든 기록 지우기').click(); await btn('모두 지우기').click(); await see('기록 0개가'); await btn('되돌리기').click(); await see('기록 6개가'); await p.reload(); await see('기록 6개가'); ok('모두 지우기와 되살리기');
await tab('홈'); await p.getByRole('link', { name: '컵 바꾸기' }).click(); await p.waitForURL('**/settings#cups'); ok('홈에서 컵 바꾸기');
assert.deepEqual(errs, []);
console.log('모두 통과');
await b.close();
