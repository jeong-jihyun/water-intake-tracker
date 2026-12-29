import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CUPS, addMonth, byDrink, fixCups, goalError, last7, liters, monthDays, streak, summary, totals, addDays, amountError, cupScale, isDay, onDay, stamp, timeLabel, total, whenError, type Entry } from '../lib/sip.ts';

const e = (at: string, ml: number): Entry => ({ id: at, consumedAt: at, amountMl: ml, createdAt: at, updatedAt: at });
test('그날 기록만 더하고 늦은 것부터 보여 준다', () => {
  const l = [e('2026-12-28T23:59', 500), e('2026-12-29T00:00', 200), e('2026-12-29T14:10', 350), e('2026-12-29T09:00', 700)];
  assert.equal(total(onDay(l, '2026-12-29')), 1250);
  assert.deepEqual(onDay(l, '2026-12-29').map((x) => x.amountMl), [350, 700, 200]);
});
test('마신 양 범위', () => {
  for (const ok of [50, 2000]) assert.equal(amountError(ok), '');
  for (const no of [49, 2001, 100.5, NaN, -200]) assert.notEqual(amountError(no), '');
});
test('앞날은 기록할 수 없다', () => {
  const now = new Date(2026, 11, 29, 18, 30);
  assert.equal(whenError('2026-12-29', '18:30', now), '');
  assert.notEqual(whenError('2026-12-29', '18:31', now), '');
  assert.notEqual(whenError('', '10:00', now), '');
});
test('날짜 넘기기와 확인', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.ok(isDay('2026-12-29')); assert.ok(!isDay('2026-02-30')); assert.ok(!isDay('x'));
  assert.equal(stamp(new Date(2026, 0, 5, 7, 3)), '2026-01-05T07:03');
});
test('컵 눈금은 마신 양보다 항상 높다', () => {
  for (const ml of [0, 499, 500, 1000, 1250, 5000, 12000]) assert.ok(cupScale(ml).top > ml);
  assert.ok(cupScale(12000).marks.length <= 7);
  assert.ok(!cupScale(0, 2000).marks.includes(2000));
});
test('시간 글자', () => { assert.equal(timeLabel('00:05'), '오전 12:05'); assert.equal(timeLabel('12:00'), '오후 12:00'); });

test('평균은 기록한 날만, 이어 채운 날은 오늘을 못 채웠으면 어제부터', () => {
  const l = [e('2026-12-26T10:00', 2000), e('2026-12-27T10:00', 1500), e('2026-12-27T11:00', 600), e('2026-12-28T10:00', 2000), e('2026-12-29T10:00', 500)];
  const t = totals(l);
  assert.equal(streak(t, 2000, '2026-12-29'), 3);
  assert.equal(streak(t, 500, '2026-12-29'), 4);
  assert.equal(streak(t, 3000, '2026-12-29'), 0);
  assert.deepEqual(summary(t, last7('2026-12-29'), 2000), { days: 4, average: 1650, hit: 3 });
  assert.deepEqual(summary(t, ['2026-01-01']), { days: 0, average: 0, hit: 0 });
});
test('달 넘기기', () => {
  assert.equal(monthDays('2028-02').length, 29); assert.equal(monthDays('2026-12').at(-1), '2026-12-31');
  assert.equal(addMonth('2026-12', 1), '2027-01'); assert.equal(addMonth('2026-01', -1), '2025-12');
});
test('막대 글자는 버림, 종류 없음도 따로 센다', () => {
  assert.equal(liters(1950), '1.9L'); assert.equal(liters(2000), '2.0L');
  assert.deepEqual(byDrink([e('2026-12-29T10:00', 200), { ...e('2026-12-29T11:00', 350), beverageType: '커피' }]).map((x) => x.name), ['커피', '종류 없음']);
});
test('목표 범위와 홈 컵', () => {
  assert.equal(goalError(100), ''); assert.notEqual(goalError(99), ''); assert.notEqual(goalError(NaN), '');
  assert.equal(fixCups(DEFAULT_CUPS.map((c) => ({ ...c, onHome: false }))).filter((c) => c.onHome).length, 1);
});
