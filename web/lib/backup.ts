// 백업 파일 만들기와 읽기. 기기 안에서만 처리한다.
import type { Look, Settings } from './db.ts';
import { DRINKS, MAX_CUPS, MAX_HOME, amountError, cupNameError, fixCups, goalError, isDay, type Cup, type Drink, type Entry } from './sip.ts';

export const MAX_BYTES = 5 * 1024 * 1024;
export type Backup = { app: 'mul-hanjan'; version: 1; savedAt: string; entries: Entry[]; settings: Settings };
export type Read = { savedAt: string; entries: Entry[]; skipped: number; settings: Settings };

export function makeBackup(entries: Entry[], s: Settings, now: Date): Backup {
  // 알림은 기기마다 허용을 받아야 하므로 담지 않는다
  return { app: 'mul-hanjan', version: 1, savedAt: now.toISOString(), entries, settings: { cups: s.cups, dailyGoalMl: s.dailyGoalMl, caffeine: s.caffeine, look: s.look } };
}
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const time = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : '');
const isDrink = (v: unknown): v is Drink => DRINKS.includes(v as Drink);

function entry(v: unknown): Entry | null {
  if (!obj(v) || typeof v.id !== 'string' || !v.id || v.id.length > 64 || typeof v.consumedAt !== 'string') return null;
  const m = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d$/.exec(v.consumedAt);
  if (!m || !isDay(m[1]) || amountError(v.amountMl as number)) return null;
  const made = time(v.createdAt) || new Date(v.consumedAt).toISOString();
  return { id: v.id, consumedAt: v.consumedAt, amountMl: v.amountMl as number, ...(isDrink(v.beverageType) && { beverageType: v.beverageType }), createdAt: made, updatedAt: time(v.updatedAt) || made };
}
function cups(v: unknown): Cup[] | undefined {
  if (!Array.isArray(v)) return undefined;
  let home = 0;
  const list = v.filter((c) => obj(c) && typeof c.name === 'string' && !cupNameError(c.name) && !amountError(c.amountMl as number)).slice(0, MAX_CUPS)
    .map((c, i) => ({ id: typeof c.id === 'string' && c.id ? c.id.slice(0, 64) : `cup-${i}`, name: c.name.trim(), amountMl: c.amountMl, onHome: c.onHome === true && ++home <= MAX_HOME }));
  const ids = new Set(list.map((c) => c.id));
  return list.length && ids.size === list.length ? fixCups(list) : undefined;
}
/** 물한잔 백업이 아니면 이유를 던진다. 모양이 틀린 기록은 건너뛰고 센다 */
export function readBackup(text: string): Read {
  let b: unknown;
  try { b = JSON.parse(text); } catch { throw new Error('백업 파일이 아니거나 내용이 깨졌어요'); }
  if (!obj(b) || b.app !== 'mul-hanjan' || !Array.isArray(b.entries)) throw new Error('물한잔 백업 파일이 아니에요');
  if (b.version !== 1) throw new Error('더 새로운 앱에서 만든 백업이에요. 앱을 새로 고친 뒤 다시 불러와 주세요');
  const map = new Map<string, Entry>();
  let skipped = 0;
  for (const v of b.entries) { const e = entry(v); if (e) map.set(e.id, e); else skipped++; }
  const s = obj(b.settings) ? b.settings : {};
  return {
    savedAt: time(b.savedAt), entries: [...map.values()], skipped,
    settings: {
      cups: cups(s.cups) ?? [],
      dailyGoalMl: goalError(s.dailyGoalMl as number) ? undefined : (s.dailyGoalMl as number),
      caffeine: Array.isArray(s.caffeine) ? s.caffeine.filter(isDrink) : undefined,
      look: ['auto', 'light', 'dark'].includes(s.look as string) ? (s.look as Look) : undefined,
    },
  };
}
/** 새로 넣을 것과, 같은 기록인데 백업 쪽이 더 나중에 고친 것만 고른다 */
export function pickNew(mine: Entry[], theirs: Entry[]) {
  const have = new Map(mine.map((e) => [e.id, e]));
  return { added: theirs.filter((e) => !have.has(e.id)), newer: theirs.filter((e) => { const o = have.get(e.id); return o && e.updatedAt > o.updatedAt; }) };
}
