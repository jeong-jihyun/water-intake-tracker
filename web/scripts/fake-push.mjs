// 시험용: 알림 서버를 흉내 내고 나머지는 진짜 앱으로 넘긴다. 받은 요청은 calls에 모은다
import http from 'node:http';
const KEY = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
/** 알림 서버에 붙지 않고 화면만 볼 때 */
export const stubPush = (c) => c.route('**/api/push', (r) => r.fulfill({ json: { key: KEY, ok: true } }));
export async function fakePush(to) {
  const calls = []; const st = { down: false };
  const s = http.createServer((q, r) => {
    if (q.url === '/api/push') {
      let t = ''; q.on('data', (d) => { t += d; }).on('end', () => {
        if (st.down) { r.writeHead(500).end('{}'); return; }
        const b = JSON.parse(t); calls.push(b);
        r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(b.op === 'key' ? { key: KEY } : { ok: true }));
      }); return;
    }
    const u = new URL(q.url, to);
    q.pipe(http.request(u, { method: q.method, headers: { ...q.headers, host: u.host } }, (a) => { r.writeHead(a.statusCode, a.headers); a.pipe(r); })).on('error', () => r.destroy());
  });
  await new Promise((k) => s.listen(0, k));
  return { base: `http://localhost:${s.address().port}`, calls, st, close: () => s.close() };
}
/** 화면과 서비스 워커에 넣을 가짜 알림 주소. 시험용 크롬은 구글 알림 서버에 붙지 못한다 */
export const fakeSub = () => {
  let on = globalThis.localStorage?.getItem('fake-sub') === '1' || !globalThis.localStorage;
  const mark = (v) => { on = v; globalThis.localStorage?.setItem('fake-sub', v ? '1' : '0'); };
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/test', toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/test', keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { mark(false); return true; } };
  PushManager.prototype.getSubscription = async () => (on ? sub : null);
  PushManager.prototype.subscribe = async () => { mark(true); return sub; };
};
