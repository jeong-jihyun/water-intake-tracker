// 알림 시각을 서버에 맞춘다. 화면과 서비스 워커가 함께 쓴다. 서버에는 알림 주소와 시각만 보낸다.
import * as db from './db.ts';
import { DEFAULT_REMINDER, reminderTimes } from './sip.ts';

async function call<T>(body: unknown): Promise<T> {
  const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`알림 서버 ${r.status}`);
  return r.json();
}
let key: Promise<Uint8Array<ArrayBuffer>> | null = null;
/** 알림 열쇠. 아이폰은 누른 직후에만 허용 창을 띄우므로 미리 받아 둔다 */
export function pushKey() {
  key ??= call<{ key: string }>({ op: 'key' }).then(({ key: k }) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
  key.catch(() => { key = null; });
  return key;
}
export async function subscribe(reg: ServiceWorkerRegistration) {
  const opt = { userVisibleOnly: true, applicationServerKey: await pushKey() };
  try { return await reg.pushManager.subscribe(opt); } catch (e) {
    const old = await reg.pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe();
    return reg.pushManager.subscribe(opt);
  }
}

/** 서비스 워커를 기다린다. 등록이 안 되는 기기에서 끝없이 멈춰 있지 않게 한다 */
export const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error('서비스 워커 없음')), 10_000))]);

let last = '';
let line: Promise<unknown> = Promise.resolve();
/** 지금 기록과 설정으로 앞으로의 알림 시각을 다시 보낸다. 차례대로 하므로 마지막 것이 남는다 */
export function syncPush(reg: ServiceWorkerRegistration): Promise<void> {
  const r = line.then(() => sync(reg));
  line = r.catch(() => {});
  return r;
}
async function sync(reg: ServiceWorkerRegistration) {
  const [entries, s, snooze] = await Promise.all([db.allEntries(), db.getSettings(), db.getValue('snooze')]);
  const r = { ...DEFAULT_REMINDER, ...s?.reminder };
  let sub = await reg.pushManager.getSubscription();
  if (!r.on) {
    if (sub) { await call({ op: 'off', endpoint: sub.endpoint }); await sub.unsubscribe(); }
    last = '';
    return;
  }
  if (Notification.permission !== 'granted') return;
  sub ??= await subscribe(reg);
  const times = reminderTimes(entries, r, new Date(), s?.dailyGoalMl, snooze ? new Date(snooze) : undefined).map((t) => t.toISOString());
  const { endpoint, keys } = sub.toJSON();
  const now = JSON.stringify([endpoint, times]);
  if (now === last) return;
  await call({ op: 'set', endpoint, p256dh: keys?.p256dh, auth: keys?.auth, times });
  last = now;
}
