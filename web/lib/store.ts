'use client';
// 화면이 함께 보는 상태. 저장이 끝난 뒤에만 화면을 바꾼다.
import { useEffect, useState, useSyncExternalStore } from 'react';
import * as db from './db.ts';
import { DEFAULT_CUPS, type Cup, type Entry } from './sip.ts';

type Toast = { id: number; text: string; undo?: () => Promise<void> };
type State = { ready: boolean; broken: boolean; entries: Entry[]; cups: Cup[]; goal?: number; toast: Toast | null };
let state: State = { ready: false, broken: false, entries: [], cups: DEFAULT_CUPS, toast: null };
const first = state;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

let channel: BroadcastChannel | null = null;
async function load() {
  try {
    const [entries, s] = await Promise.all([db.allEntries(), db.getSettings()]);
    set({ ready: true, broken: false, entries, cups: s?.cups ?? DEFAULT_CUPS, goal: s?.dailyGoalMl });
  } catch { set({ ready: true, broken: true }); }
}
/** 앱을 열 때 한 번. 다른 탭에서 바뀌었거나 다시 앞으로 나오면 새로 읽는다 */
export function boot() {
  load();
  if ('BroadcastChannel' in window) { channel = new BroadcastChannel('mul-hanjan'); channel.onmessage = load; }
  const seen = () => { if (document.visibilityState === 'visible') load(); };
  document.addEventListener('visibilitychange', seen);
  return () => { channel?.close(); channel = null; document.removeEventListener('visibilitychange', seen); };
}

let timer: ReturnType<typeof setTimeout>;
let n = 0;
export function say(text: string, undo?: () => Promise<void>) {
  clearTimeout(timer);
  set({ toast: { id: ++n, text, undo } });
  timer = setTimeout(() => set({ toast: null }), 5000);
}
export const hush = () => { clearTimeout(timer); set({ toast: null }); };

async function save(work: () => Promise<unknown>, next: (list: Entry[]) => Entry[]) {
  try { await work(); } catch { say('저장하지 못했어요. 다시 눌러 주세요'); return false; }
  set({ entries: next(state.entries) });
  channel?.postMessage(1);
  return true;
}
const put = (e: Entry) => save(() => db.putEntry(e), (l) => [...l.filter((x) => x.id !== e.id), e]);
const drop = (id: string) => save(() => db.removeEntry(id), (l) => l.filter((x) => x.id !== id));

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
export type Draft = Pick<Entry, 'consumedAt' | 'amountMl' | 'beverageType'>;

export async function addEntry(d: Draft, text: string) {
  const at = new Date().toISOString();
  const e: Entry = { ...d, id: newId(), createdAt: at, updatedAt: at };
  if (!(await put(e))) return false;
  say(text, async () => { if (await drop(e.id)) say('방금 기록을 되돌렸어요'); });
  // 브라우저가 공간이 부족할 때 기록을 지우지 않도록 부탁한다
  navigator.storage?.persist?.().catch(() => {});
  return true;
}
export async function editEntry(old: Entry, d: Draft) {
  if (!(await put({ ...old, ...d, updatedAt: new Date().toISOString() }))) return false;
  say('기록을 고쳤어요', async () => { if (await put(old)) say('고치기 전으로 되돌렸어요'); });
  return true;
}
export async function deleteEntry(old: Entry) {
  if (!(await drop(old.id))) return false;
  say('기록을 지웠어요', async () => { if (await put(old)) say('지운 기록을 되살렸어요'); });
  return true;
}

export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => first);

/** 지금 시각. 자정이 지나거나 앱으로 돌아오면 '오늘'이 바뀌도록 갱신한다 */
export function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}
