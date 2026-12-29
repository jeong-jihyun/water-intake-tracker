// 4단계 점검: 알림 켜기, 시각 맞추기, 알림에서 기록. 먼저 npm run build && npx next start
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fakePush, fakeSub } from './fake-push.mjs';
const f = await fakePush(process.argv[2] ?? 'http://localhost:3000');
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', permissions: ['notifications'] });
await c.addInitScript(fakeSub);
const p = await c.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
const ok = (t) => console.log('확인:', t);
const till = async (fn, why) => { for (let i = 0; i < 80; i++) { if (await fn()) return; await p.waitForTimeout(100); } assert.fail(why); };
const sets = () => f.calls.filter((x) => x.op === 'set');
// 낮 12시로 맞춰 언제 돌려도 같은 결과가 나오게 한다
const noon = new Date(); noon.setUTCHours(3, 0, 0, 0);
await p.clock.install({ time: noon });

await p.goto(`${f.base}/settings#remind`);
await p.getByRole('switch', { name: /알림 받기/ }).click();
await p.getByText('알림을 켰어요').waitFor();
await till(() => sets().length, '시각을 보내지 않음');
assert.equal(new Date(sets().at(-1).times[0]).getTime(), +noon + 3600_000); ok('켜면 다음 알림 시각을 보냄');
assert.deepEqual(Object.keys(sets().at(-1)).sort(), ['auth', 'endpoint', 'op', 'p256dh', 'times']); ok('마신 기록은 보내지 않음');
await p.getByRole('button', { name: '2시간' }).click();
await till(() => new Date(sets().at(-1).times[0]).getTime() === +noon + 3600_000, '2시간'); // 9시부터 2시간마다: 13시
await p.getByRole('button', { name: '1시간', exact: true }).click();
await p.locator('#r-end').fill('08:00'); await p.getByText('끝 시간은 시작보다 늦어야 해요').waitFor(); await p.locator('#r-end').fill('21:00'); ok('거꾸로 된 시간은 막음');
let n = sets().length;
await p.clock.setFixedTime(+noon + 20 * 60_000);
await p.goto(f.base); await p.getByRole('button', { name: '머그 350밀리리터 기록' }).click();
await till(() => sets().length > n && new Date(sets().at(-1).times[0]).getTime() === +noon + 80 * 60_000, '기록 뒤 다시 세기'); ok('마시면 그때부터 다시 셈');
await p.getByText('오후 1:20').waitFor(); ok('홈에 다음 알림');

const sw = c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker');
await sw.evaluate(fakeSub);
const cdp = await c.newCDPSession(p);
let reg; cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { reg = e.registrations.find((r) => !r.isDeleted)?.registrationId ?? reg; });
await cdp.send('ServiceWorker.enable'); await till(() => reg, '서비스 워커');
const push = () => cdp.send('ServiceWorker.deliverPushMessage', { origin: f.base, registrationId: reg, data: '{"type":"drink"}' });
const shown = () => sw.evaluate(async () => (await self.registration.getNotifications()).map((x) => ({ title: x.title, body: x.body, tag: x.tag, acts: (x.actions ?? []).map((a) => a.title) })));
const press = (tag, action) => sw.evaluate(async ([t, a]) => { const [x] = await self.registration.getNotifications({ tag: t }); try { self.dispatchEvent(new NotificationEvent('notificationclick', { notification: x, action: a })); } catch { /* 시험용 누르기라 기다리기만 안 된다 */ } }, [tag, action]);
await push(); await till(async () => (await shown()).length, '알림이 안 뜸');
assert.deepEqual((await shown())[0], { title: '물 한 잔 어때요?', body: '오늘 350ml', tag: 'drink', acts: ['종이컵 200ml 마심', '30분 뒤에'] }); ok('알림에 오늘 마신 양과 버튼');
await press('drink', 'drink');
await p.waitForFunction(() => document.querySelector('.big')?.textContent === '550ml'); ok('알림에서 바로 기록, 열린 화면도 바뀜');
await till(async () => (await shown()).some((x) => x.tag === 'done' && x.title === '200ml 기록했어요'), '기록했다는 알림');
await press('done', 'undo'); await p.waitForFunction(() => document.querySelector('.big')?.textContent === '350ml'); ok('알림에서 되돌리기');
await push(); await till(async () => (await shown()).some((x) => x.tag === 'drink'), '두 번째 알림');
n = sets().length; await press('drink', 'later'); await till(() => sets().length > n, '미루기');
{ const d = new Date(sets().at(-1).times[0]) - Date.now(); assert.ok(Math.abs(d - 1800_000) < 20_000 || d < 0, `${d}`); } ok('30분 뒤에');

await p.goto(`${f.base}/settings#remind`);
n = sets().length; await p.getByRole('button', { name: '1분 뒤 시험 알림 받기' }).click(); await p.getByText('앱을 닫고 기다려 보세요').waitFor(); assert.ok(sets().length > n); ok('시험 알림');
await p.goto(f.base); await p.getByRole('button', { name: '종이컵 200밀리리터 기록' }).click(); await p.getByText('오후 1:20').waitFor(); await p.reload(); await p.getByText('오후 1:20').waitFor(); ok('마시면 미뤄 둔 알림은 없어짐'); await p.goto(`${f.base}/settings#remind`);
f.st.down = true; await p.getByRole('button', { name: '3시간' }).click(); await p.getByText('알림 서버에 연결하지 못했어요. 인터넷이').waitFor(); ok('서버가 안 되면 알려 줌');
f.st.down = false; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.getByText('알림 서버에 연결하지 못했어요. 인터넷이').waitFor({ state: 'detached' }); ok('이어지면 다시 맞춤');
await p.getByRole('switch', { name: /알림 받기/ }).click(); await till(() => f.calls.at(-1).op === 'off', '끄기'); ok('끄면 서버에서 지움');
await p.goto(f.base); await p.getByText('알림 꺼짐').waitFor();
const c2 = await b.newContext({ locale: 'ko-KR', permissions: ['notifications'], serviceWorkers: 'block' }); await c2.addInitScript(fakeSub);
const p2 = await c2.newPage(); await p2.goto(`${f.base}/settings#remind`); await p2.getByRole('switch', { name: /알림 받기/ }).click(); await p2.getByText('알림을 켜지 못했어요').waitFor({ timeout: 15000 }); ok('준비가 안 된 기기에서는 이유를 알려 줌');
assert.deepEqual(errs, []);
console.log('모두 통과'); await b.close(); f.close();
