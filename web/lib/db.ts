// 기기 안 데이터베이스(IndexedDB). 서비스 워커에서도 쓸 수 있도록 화면 코드에 기대지 않는다.
import type { Cup, Drink, Entry } from './sip.ts';

export type Look = 'auto' | 'light' | 'dark';
export type Settings = { dailyGoalMl?: number; cups: Cup[]; caffeine?: Drink[]; look?: Look };
const NAME = 'mul-hanjan';
let opening: Promise<IDBDatabase> | null = null;

function open() {
  opening ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('entries', { keyPath: 'id' });
      r.result.createObjectStore('kv');
    };
    r.onsuccess = () => {
      const db = r.result;
      const drop = () => { opening = null; };
      db.onclose = drop;
      db.onversionchange = () => { db.close(); drop(); };
      ok(db);
    };
    r.onerror = () => { opening = null; no(r.error); };
    r.onblocked = () => { opening = null; no(new Error('blocked')); };
  });
  return opening;
}
async function run<T>(mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((ok, no) => {
    const t = db.transaction(['entries', 'kv'], mode);
    const r = work(t);
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => no(t.error ?? new Error('저장 실패'));
  });
}
export const allEntries = () => run<Entry[]>('readonly', (t) => t.objectStore('entries').getAll());
export const putEntry = (e: Entry) => run('readwrite', (t) => t.objectStore('entries').put(e));
export const removeEntry = (id: string) => run('readwrite', (t) => t.objectStore('entries').delete(id));
export const getSettings = () => run<Settings | undefined>('readonly', (t) => t.objectStore('kv').get('settings'));
export const putSettings = (s: Settings) => run('readwrite', (t) => t.objectStore('kv').put(s, 'settings'));
export const clearEntries = () => run('readwrite', (t) => t.objectStore('entries').clear());
/** 여러 기록을 한꺼번에. 하나라도 실패하면 모두 넣지 않는다 */
export const putEntries = (list: Entry[]) => run('readwrite', (t) => {
  const s = t.objectStore('entries');
  list.forEach((e) => s.put(e));
  return s.count();
});
