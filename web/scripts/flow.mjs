// 실제 화면을 눌러 보는 점검. 먼저 npm run build && npx next start
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000';
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
const p = await c.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.clock.install({ time: new Date('2026-12-29T18:30:00+09:00') });
await p.goto(base);
const big = () => p.locator('.big').first();
const is = async (t, why) => { await p.waitForFunction((x) => document.querySelector('.big')?.textContent === x, t, { timeout: 5000 }).catch(async () => assert.fail(`${why}: ${await big().textContent()} ≠ ${t}`)); console.log('확인:', why); };
const btn = (n) => p.getByRole('button', { name: n });
const sheet = p.locator('dialog');

await is('0ml', '처음은 0ml');
await btn('머그 350밀리리터 기록').click(); await is('350ml', '컵 한 번에 기록');
await btn('되돌리기').click(); await is('0ml', '되돌리기');
await btn('텀블러 500밀리리터 기록').click(); await is('500ml', '텀블러');
await btn('종이컵 200밀리리터 기록').click(); await is('700ml', '종이컵');
await p.reload(); await is('700ml', '새로 고쳐도 남음');

await btn('추가').click();
await p.fill('#amount', '20'); await btn('기록하기').click();
assert.match(await p.textContent('#amount-err'), /50ml에서/);
await p.fill('#time', '23:00'); await p.fill('#amount', '300'); await btn('기록하기').click();
assert.match(await p.textContent('#when-err'), /앞선/); console.log('확인: 잘못된 양과 앞날 막기');
await p.fill('#time', '09:05'); await btn('커피').click(); await btn('기록하기').click();
await is('1,000ml', '직접 넣기'); assert.equal(await sheet.count(), 0);
assert.match(await p.locator('.ent').last().textContent(), /오전 9:05커피카페인300ml/);

await btn('추가').click(); await p.goBack(); await sheet.waitFor({ state: 'detached' });
assert.equal(new URL(p.url()).pathname, '/'); console.log('확인: 뒤로 가기는 창만 닫음');
await btn('추가').click(); await p.keyboard.press('Escape'); await sheet.waitFor({ state: 'detached' });
await btn('추가').click(); await p.mouse.click(195, 20); await sheet.waitFor({ state: 'detached' }); console.log('확인: Esc·바깥 누르기로 닫기');

// 창을 열어 둔 채 시간이 흐르면 저장하는 때로 적힌다
await btn('추가').click(); await p.clock.fastForward('10:00'); await btn('기록하기').click();
await is('1,350ml', '열어 둔 창에서 기록'); assert.match(await p.locator('.ent').first().textContent(), /오후 6:4\d/);

await p.locator('.ent').first().click(); await p.fill('#amount', '100'); await btn('고친 내용 저장').click(); await is('1,100ml', '고치기');
await btn('되돌리기').click(); await is('1,350ml', '고치기 되돌리기');
await p.locator('.ent').first().click(); await btn('이 기록 지우기').click(); await btn('취소').click(); await btn('이 기록 지우기').click(); await btn('지우기').click();
await is('1,000ml', '지우기'); assert.equal(await sheet.count(), 0);
await btn('되돌리기').click(); await is('1,350ml', '지우기 되돌리기');

await p.getByRole('link', { name: '기록', exact: true }).click(); await p.waitForURL('**/log');
await btn('전날').click(); await is('0ml', '어제는 비어 있음');
await btn('이 날짜에 추가').click(); await p.fill('#time', '21:00'); await btn('기록하기').click(); await is('350ml', '어제에 추가');
await p.reload(); await is('350ml', '보던 날짜 유지');
await p.locator('.ent').click(); await p.fill('#date', '2026-12-29'); await p.fill('#time', '08:00'); await btn('고친 내용 저장').click(); await is('0ml', '다른 날로 옮기기');
await btn('오늘로 가기').click(); await is('1,700ml', '옮긴 기록이 오늘에');
assert.ok(await btn('다음 날').isDisabled());

const q = await c.newPage(); await q.clock.install({ time: new Date('2026-12-29T18:45:00+09:00') }); await q.goto(base);
await q.getByRole('button', { name: '머그 350밀리리터 기록' }).click(); await is('2,050ml', '다른 탭에서 기록하면 따라 바뀜'); await q.close();

await p.goto(base); await is('2,050ml', '홈'); await p.clock.fastForward('06:00:00'); await is('0ml', '자정이 지나면 새 하루');
assert.deepEqual(errs, []);
console.log('모두 통과');
await b.close();
