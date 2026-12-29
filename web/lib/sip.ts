// 물한잔 계산 규칙. 화면과 저장소에 기대지 않는 순수 함수만 둔다.
export const DRINKS = ['물', '차', '커피', '우유', '기타'] as const;
export type Drink = (typeof DRINKS)[number];

export type Entry = {
  id: string;
  /** 마신 때. 기기 시각 그대로 'YYYY-MM-DDTHH:mm' (시간대가 바뀌어도 날짜가 옮겨 가지 않게) */
  consumedAt: string;
  amountMl: number;
  beverageType?: Drink;
  createdAt: string;
  updatedAt: string;
};
export type Cup = { id: string; name: string; amountMl: number; onHome: boolean };

export const MIN_ML = 50;
export const MAX_ML = 2000;
export const DEFAULT_CUPS: Cup[] = [
  { id: 'paper', name: '종이컵', amountMl: 200, onHome: true },
  { id: 'mug', name: '머그', amountMl: 350, onHome: true },
  { id: 'tumbler', name: '텀블러', amountMl: 500, onHome: true },
];

const p2 = (n: number) => String(n).padStart(2, '0');
export const dayOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const timeOf = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const stamp = (d: Date) => `${dayOf(d)}T${timeOf(d)}`;
export const entryDay = (e: Entry) => e.consumedAt.slice(0, 10);
export const entryTime = (e: Entry) => e.consumedAt.slice(11, 16);

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00`);
  d.setDate(d.getDate() + n);
  return dayOf(d);
}
export function isDay(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(+new Date(`${s}T12:00`)) && dayOf(new Date(`${s}T12:00`)) === s;
}

/** 그날 기록, 늦게 마신 것부터 */
export function onDay(list: Entry[], day: string) {
  return list
    .filter((e) => entryDay(e) === day)
    .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt) || b.createdAt.localeCompare(a.createdAt));
}
export const total = (list: Entry[]) => list.reduce((s, e) => s + e.amountMl, 0);

export function amountError(ml: number) {
  return Number.isInteger(ml) && ml >= MIN_ML && ml <= MAX_ML ? '' : '50ml에서 2,000ml 사이로 넣어 주세요';
}
export function whenError(day: string, time: string, now: Date) {
  if (!isDay(day) || !/^\d{2}:\d{2}$/.test(time)) return '날짜와 시간을 골라 주세요';
  return `${day}T${time}` > stamp(now) ? '지금보다 앞선 날짜와 시간을 골라 주세요' : '';
}

/** 눈금 컵의 꼭대기 양과 눈금. 목표가 없으면 마신 양에 맞춰 500ml씩 커진다 */
export function cupScale(ml: number, goal?: number) {
  const step = Math.ceil((ml + 1) / 500) * 500 * 1.04;
  const top = Math.max(goal ? goal * 1.12 : 1040, step);
  const gap = top > 8000 ? 2000 : top > 4200 ? 1000 : 500;
  const marks: number[] = [];
  for (let m = gap; m < top; m += gap) if (!goal || Math.abs(m - goal) > top * 0.16) marks.push(m);
  return { top, marks };
}

/** 아이콘을 길게 눌러 기록하는 양 */
export const SHORTCUT_ML = [200, 350, 500];
export const MIN_GOAL = 100;
export const MAX_GOAL = 10000;
export const MAX_CUPS = 6;
export const MAX_HOME = 3;
/** 카페인으로 셀 수 있는 음료. 보리차처럼 카페인이 없는 차를 주로 마시면 '차'를 뺄 수 있다 */
export const CAFFEINE: Drink[] = ['차', '커피', '기타'];
export const DEFAULT_CAFFEINE: Drink[] = ['차', '커피'];
export const hasCaffeine = (e: Entry, drinks: Drink[]) => !!e.beverageType && drinks.includes(e.beverageType);

export function goalError(ml: number) {
  return Number.isInteger(ml) && ml >= MIN_GOAL && ml <= MAX_GOAL ? '' : '100ml에서 10,000ml 사이로 넣어 주세요';
}
export function cupNameError(name: string) {
  return name.trim() && name.trim().length <= 10 ? '' : '컵 이름을 10자 안으로 넣어 주세요';
}
/** 홈에 보이는 컵은 1개에서 3개. 지우고 나서 하나도 없으면 첫 컵을 보인다 */
export function fixCups(cups: Cup[]): Cup[] {
  if (!cups.length || cups.some((c) => c.onHome)) return cups;
  return cups.map((c, i) => (i ? c : { ...c, onHome: true }));
}

/** 날짜마다 마신 양 */
export function totals(list: Entry[]) {
  const m = new Map<string, number>();
  for (const e of list) m.set(entryDay(e), (m.get(entryDay(e)) ?? 0) + e.amountMl);
  return m;
}
/** 하루 평균은 기록이 있는 날만 센다 */
export function summary(sums: Map<string, number>, days: string[], goal?: number) {
  const got = days.map((d) => sums.get(d) ?? 0).filter((v) => v > 0);
  return {
    days: got.length,
    average: got.length ? got.reduce((s, v) => s + v, 0) / got.length : 0,
    hit: goal ? got.filter((v) => v >= goal).length : 0,
  };
}
/** 이어서 목표를 채운 날. 오늘을 아직 못 채웠으면 어제부터 센다 */
export function streak(sums: Map<string, number>, goal: number, today: string) {
  let n = 0;
  let d = (sums.get(today) ?? 0) >= goal ? today : addDays(today, -1);
  while ((sums.get(d) ?? 0) >= goal) { n++; d = addDays(d, -1); }
  return n;
}
export function byDrink(list: Entry[]) {
  return [...DRINKS, undefined]
    .map((d) => ({ name: d ?? '종류 없음', drink: d, ml: total(list.filter((e) => e.beverageType === d)) }))
    .filter((x) => x.ml > 0)
    .sort((a, b) => b.ml - a.ml);
}
export const last7 = (today: string) => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
export const isMonth = (s: string | null | undefined): s is string => !!s && isDay(`${s}-01`);
export function monthDays(month: string) {
  const [y, m] = month.split('-').map(Number);
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${month}-${p2(i + 1)}`);
}
export const addMonth = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  return dayOf(new Date(y, m - 1 + n, 1)).slice(0, 7);
};
/** 막대 위 글자. 1,950을 2.0L로 올려 적으면 목표를 채운 것처럼 보이므로 버림한다 */
export const liters = (ml: number) => `${(Math.floor(ml / 100) / 10).toFixed(1)}L`;

export type Reminder = { on: boolean; everyMin: number; start: string; end: string; /** 목표를 채우면 그날은 쉬기 */ rest: boolean };
export const DEFAULT_REMINDER: Reminder = { on: false, everyMin: 60, start: '09:00', end: '21:00', rest: true };
export const EVERY = [[60, '1시간'], [90, '1시간 30분'], [120, '2시간'], [180, '3시간']] as const;
export const REMIND_DAYS = 7;
export const windowError = (start: string, end: string) => (/^\d{2}:\d{2}$/.test(start) && /^\d{2}:\d{2}$/.test(end) && start < end ? '' : '끝 시간은 시작보다 늦어야 해요');

/** 앞으로 7일 동안 알림을 보낼 때. 마지막으로 마신 때부터 다시 세고, 정한 시간대 밖에는 보내지 않는다 */
export function reminderTimes(list: Entry[], r: Reminder, now: Date, goal?: number, snooze?: Date): Date[] {
  if (!r.on || r.everyMin < 15 || windowError(r.start, r.end)) return [];
  const today = dayOf(now);
  const out: Date[] = [];
  for (let i = 0; i < REMIND_DAYS; i++) {
    const day = addDays(today, i);
    const from = new Date(`${day}T${r.start}`);
    const to = new Date(`${day}T${r.end}`);
    let t = from;
    if (!i) {
      const mine = onDay(list, day);
      if (goal && r.rest && total(mine) >= goal) continue;
      if (mine.length) {
        const next = new Date(+new Date(mine[0].consumedAt) + r.everyMin * 60_000);
        if (next > from) t = next;
      }
    }
    for (; t <= to; t = new Date(+t + r.everyMin * 60_000)) if (t > now) out.push(t);
  }
  return snooze && snooze > now ? [snooze, ...out.filter((t) => t > snooze)] : out;
}
export function whenLabel(t: Date, now: Date) {
  const d = dayOf(t), today = dayOf(now);
  return `${d === today ? '' : d === addDays(today, 1) ? '내일 ' : `${dayLabel(d)} `}${timeLabel(timeOf(t))}`;
}

export const num = (n: number) => Math.round(n).toLocaleString('ko-KR');
export function dayLabel(day: string) {
  return new Date(`${day}T12:00`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
}
export function timeLabel(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${p2(m)}`;
}
