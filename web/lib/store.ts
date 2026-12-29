'use client';
// 화면이 함께 보는 상태. 저장이 끝난 뒤에만 화면을 바꾼다.
import { useEffect, useState, useSyncExternalStore } from 'react';
import * as db from './db.ts';
import { DEFAULT_CAFFEINE, DEFAULT_CUPS, fixCups, type Cup, type Drink, type Entry } from './sip.ts';

type Toast = { id: number; text: string; undo?: () => Promise<void> };
type State = { ready: boolean; broken: boolean; entries: Entry[]; cups: Cup[]; goal?: number; caffeine: Drink[]; look: db.Look; toast: Toast | null };
let state: State = { ready: false, broken: false, entries: [], cups: DEFAULT_CUPS, caffeine: DEFAULT_CAFFEINE, look: 'auto', toast: null };
const first = state;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

const COLORS = { light: '#F4F8FB', dark: '#0B1D2A' };
/** 밝기를 화면에 입힌다. 다음에 열 때 깜빡이지 않도록 고른 값을 따로 적어 둔다(layout.tsx의 첫 스크립트가 읽음) */
function paint(look: db.Look) {
  const root = document.documentElement;
  if (look === 'auto') delete root.dataset.look; else root.dataset.look = look;
  document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]').forEach((m) => {
    m.content = COLORS[look === 'auto' ? (m.media.includes('dark') ? 'dark' : 'light') : look];
  });
  try { localStorage.setItem('look', look); } catch { /* 적어 두지 못해도 화면은 바뀐다 */ }
}

let channel: BroadcastChannel | null = null;
async function load() {
  try {
    const [entries, s] = await Promise.all([db.allEntries(), db.getSettings()]);
    set({ ready: true, broken: false, entries, cups: s?.cups ?? DEFAULT_CUPS, goal: s?.dailyGoalMl, caffeine: s?.caffeine ?? DEFAULT_CAFFEINE, look: s?.look ?? 'auto' });
    paint(state.look);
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

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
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

type Prefs = Partial<Pick<State, 'cups' | 'goal' | 'caffeine' | 'look'>>;
// 설정은 한 덩어리로 저장하므로 차례대로 한다. 겹치면 먼저 바꾼 값이 옛값으로 덮인다
let line: Promise<unknown> = Promise.resolve();
export function savePrefs(p: Prefs): Promise<boolean> {
  const r = line.then(() => store(p));
  line = r;
  return r;
}
async function store(p: Prefs) {
  const { cups, goal, caffeine, look } = { ...state, ...p };
  try { await db.putSettings({ cups: fixCups(cups), dailyGoalMl: goal, caffeine, look }); } catch { say('저장하지 못했어요. 다시 눌러 주세요'); return false; }
  set({ cups: fixCups(cups), goal, caffeine, look });
  if (p.look) paint(p.look);
  channel?.postMessage(1);
  return true;
}
export async function removeCup(id: string) {
  const old = state.cups;
  if (await savePrefs({ cups: old.filter((c) => c.id !== id) })) say('컵을 지웠어요', async () => { await savePrefs({ cups: old }); });
}
export async function wipe() {
  const old = state.entries;
  if (await save(db.clearEntries, () => [])) say('기록을 모두 지웠어요', async () => { if (await save(() => db.putEntries(old), (l) => [...l, ...old])) say('지운 기록을 되살렸어요'); });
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
