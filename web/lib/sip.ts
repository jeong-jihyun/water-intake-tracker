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

export const num = (n: number) => Math.round(n).toLocaleString('ko-KR');
export function dayLabel(day: string) {
  return new Date(`${day}T12:00`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
}
export function timeLabel(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${p2(m)}`;
}
