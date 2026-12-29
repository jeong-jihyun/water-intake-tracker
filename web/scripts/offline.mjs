// 3단계 점검: 인터넷 없이 쓰기, 바로 기록 주소, 설치 정보. 먼저 npm run build && npx next start
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000';
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
const p = await c.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
const ok = (t) => console.log('확인:', t);
const is = async (t) => { await p.waitForFunction((x) => document.querySelector('.big')?.textContent === x, t, { timeout: 8000 }).catch(async () => assert.fail(`${await p.locator('.big').first().textContent().catch(() => '없음')} ≠ ${t}`)); };
const btn = (n) => p.getByRole('button', { name: n });

const m = await (await c.request.get(`${base}/manifest.webmanifest`)).json();
assert.deepEqual(m.shortcuts.map((s) => s.url), ['/?ml=200', '/?ml=350', '/?ml=500']);
for (const i of [...m.icons, ...m.shortcuts[0].icons]) assert.equal((await c.request.get(base + i.src)).status(), 200, i.src);
ok('설치 정보와 아이콘');

await p.goto(`${base}/settings`);
await p.getByText('인터넷 없이 쓸 준비가 됐어요').waitFor({ timeout: 25000 });
await p.waitForTimeout(1500);
await c.setOffline(true);
await p.goto(base); await is('0ml'); await btn('머그 350밀리리터 기록').click(); await is('350ml'); ok('끊긴 채로 열고 기록');
for (const [t, sel] of [['기록', '.sum'], ['통계', '.nums'], ['설정', '#install'], ['홈', '.quick']]) {
  await p.getByRole('link', { name: t, exact: true }).click(); await p.locator(sel).waitFor({ timeout: 10000 });
}
ok('끊긴 채로 네 화면 옮겨 다니기');
await p.goto(`${base}/log?d=2026-01-05`); await p.locator('.sum').waitFor();
await p.goto(`${base}/?ml=500`); await is('850ml'); assert.equal(new URL(p.url()).search, ''); await p.reload(); await is('850ml'); ok('바로 기록 주소는 한 번만 적힘');
await p.goto(`${base}/?ml=99999`); await is('850ml'); ok('정해 둔 양이 아니면 적지 않음');
await c.setOffline(false);
await p.reload(); await is('850ml'); ok('다시 이어져도 기록 그대로');
assert.deepEqual(errs, []);

// 느린 인터넷: 3초를 넘기면 담아 둔 화면
await c.route((u) => u.pathname === '/', async (r) => { await new Promise((k) => setTimeout(k, 9000)); await r.continue().catch(() => {}); });
const t0 = Date.now(); await p.goto(base); await is('850ml'); assert.ok(Date.now() - t0 < 7000, `${Date.now() - t0}ms`); ok('인터넷이 느리면 담아 둔 화면');
console.log('모두 통과');
await b.close();
