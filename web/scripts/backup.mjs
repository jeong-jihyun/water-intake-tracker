// 5단계 점검: 백업 만들기, 다른 기기에서 불러오기, 되돌리기. 먼저 npm run build && npx next start
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:3000';
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, env: { ...process.env, LC_ALL: 'C.UTF-8' } } : {});
const errs = [];
const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', acceptDownloads: true, ...o }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); return p; };
const ok = (t) => console.log('확인:', t);
const is = (p, t) => p.waitForFunction((x) => document.querySelector('.big')?.textContent === x, t);
const load = async (p, buffer, name = 'a.json') => { await p.goto(`${base}/settings#backup`); await p.getByText('마지막 백업').waitFor(); await p.locator('#backup-file').setInputFiles({ name, mimeType: 'application/json', buffer }); };

const a = await open();
await a.goto(`${base}/settings`); assert.ok(await a.getByRole('button', { name: '백업 만들기' }).isDisabled()); ok('기록이 없으면 백업 버튼이 꺼짐');
await a.goto(base); await a.getByRole('button', { name: '머그 350밀리리터 기록' }).click(); await is(a, '350ml'); await a.getByRole('button', { name: '종이컵 200밀리리터 기록' }).click(); await is(a, '550ml');
await a.goto(`${base}/settings#backup`);
const [d] = await Promise.all([a.waitForEvent('download'), a.getByRole('button', { name: '백업 만들기' }).click()]);
assert.match(d.suggestedFilename(), /^물한잔_백업_\d{4}-\d{2}-\d{2}\.json$/);
await a.getByText('마지막 백업: 없음').waitFor({ state: 'detached' });
const file = await readFile(await d.path()); assert.equal(JSON.parse(file).entries.length, 2); ok('백업 파일 내려받기');

const n = await open();
await load(n, file); await n.getByText('새로 넣을 것은 2개').waitFor();
await n.getByRole('dialog').getByRole('button', { name: '불러오기' }).click(); await n.getByText('기록 2개를 불러왔어요').waitFor();
await n.getByRole('button', { name: '되돌리기' }).click(); await n.getByText('기록 0개가').waitFor(); ok('불러온 뒤 되돌리기');
await load(n, file); await n.getByRole('dialog').getByRole('button', { name: '불러오기' }).click(); await n.getByText('기록 2개를 불러왔어요').waitFor(); await n.goto(base); await is(n, '550ml'); ok('다른 기기에서 불러오기');
await load(n, file); await n.getByText('새로 넣을 것은 0개').waitFor(); assert.ok(await n.getByRole('dialog').getByRole('button', { name: '불러오기' }).isDisabled()); ok('두 번 불러와도 늘지 않음');
await load(n, Buffer.from('안녕')); await n.getByText('백업 파일이 아니거나').waitFor();
await load(n, Buffer.alloc(5 * 1024 * 1024 + 1)); await n.getByText('5MB보다 큰').waitFor(); ok('다른 파일과 너무 큰 파일은 막음');
assert.deepEqual(errs, []);
console.log('모두 통과'); await b.close();
