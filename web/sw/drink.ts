// 마시기 알림: 받으면 띄우고, 알림의 버튼으로 바로 기록한다
import * as db from '../lib/db.ts';
import { syncPush } from '../lib/push.ts';
import { DEFAULT_CUPS, dayOf, num, onDay, stamp, total, type Entry } from '../lib/sip.ts';
declare const self: ServiceWorkerGlobalScope;
type Extra = NotificationOptions & { actions?: { action: string; title: string }[]; renotify?: boolean };

const today = async () => total(onDay(await db.allEntries(), dayOf(new Date())));
const tell = () => { const c = new BroadcastChannel('mul-hanjan'); c.postMessage(1); c.close(); };
const show = (title: string, o: Extra) => self.registration.showNotification(title, { icon: '/icon-192.png', badge: '/badge-96.png', lang: 'ko', ...o });
const sync = () => syncPush(self.registration).catch(() => { /* 앱을 열 때 다시 맞춘다 */ });

async function remind() {
  let body = '한 잔 마시고 기록해 보세요';
  let cup = DEFAULT_CUPS[0];
  try {
    const [ml, s] = await Promise.all([today(), db.getSettings()]);
    const goal = s?.dailyGoalMl;
    cup = (s?.cups ?? DEFAULT_CUPS).find((c) => c.onHome) ?? cup;
    body = ml ? `오늘 ${num(ml)}ml${goal && goal > ml ? `, 목표까지 ${num(goal - ml)}ml` : ''}` : '오늘은 아직 기록이 없어요';
  } catch { /* 읽지 못해도 알림은 띄운다 */ }
  const o: Extra = { body, tag: 'drink', renotify: true, data: { ml: cup.amountMl }, actions: [{ action: 'drink', title: `${cup.name} ${num(cup.amountMl)}ml 마심` }, { action: 'later', title: '30분 뒤에' }] };
  await show('물 한 잔 어때요?', o);
}
async function drink(ml: number) {
  const at = new Date();
  const e: Entry = { id: crypto.randomUUID(), consumedAt: stamp(at), amountMl: ml, beverageType: '물', createdAt: at.toISOString(), updatedAt: at.toISOString() };
  try { await db.putEntry(e); await db.setValue('snooze'); } catch { await show('기록하지 못했어요', { body: '앱을 열어 다시 기록해 주세요', tag: 'done' }); return; }
  tell();
  const o: Extra = { body: `오늘 ${num(await today())}ml`, tag: 'done', silent: true, data: { id: e.id }, actions: [{ action: 'undo', title: '되돌리기' }] };
  await show(`${num(ml)}ml 기록했어요`, o);
  await sync();
  await new Promise((ok) => setTimeout(ok, 6000));
  (await self.registration.getNotifications({ tag: 'done' })).forEach((n) => n.close());
}
async function open() {
  const all = await self.clients.matchAll({ type: 'window' });
  if (all[0]) await all[0].focus(); else await self.clients.openWindow('/');
}

self.addEventListener('push', (e) => e.waitUntil(remind()));
self.addEventListener('notificationclick', (e) => {
  const { action, notification: n } = e;
  n.close();
  e.waitUntil((async () => {
    if (action === 'drink') return drink(Number(n.data?.ml) || 200);
    if (action === 'later') { await db.setValue('snooze', new Date(Date.now() + 30 * 60_000).toISOString()); tell(); return sync(); }
    if (action === 'undo') { await db.removeEntry(n.data.id); tell(); return sync(); }
    return open();
  })());
});
// 브라우저가 알림 주소를 바꾸면 새 주소로 다시 맞춘다
self.addEventListener('pushsubscriptionchange', (e) => (e as ExtendableEvent).waitUntil(sync()));
