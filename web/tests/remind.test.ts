import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CUPS, DEFAULT_REMINDER, dayOf, reminderTimes, stamp, whenLabel, windowError, type Entry } from '../lib/sip.ts';
import { makeBackup, pickNew, readBackup } from '../lib/backup.ts';

const e = (at: string, ml = 200, id = at): Entry => ({ id, consumedAt: at, amountMl: ml, beverageType: '물', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' });
const R = { ...DEFAULT_REMINDER, on: true, everyMin: 60, start: '09:00', end: '21:00' };
const at = (s: string) => new Date(s);
const today = (l: Date[], d = '2026-12-29') => l.filter((t) => dayOf(t) === d).map((t) => stamp(t).slice(11));

test('알림: 마지막으로 마신 때부터 다시 센다', () => {
  const l = reminderTimes([e('2026-12-29T13:20')], R, at('2026-12-29T13:30'));
  assert.equal(today(l)[0], '14:20'); assert.equal(today(l).at(-1), '20:20');
  assert.equal(today(l, '2026-12-30')[0], '09:00');
});
test('알림: 기록이 없으면 시작 시간부터, 지난 때는 빼고', () => {
  assert.deepEqual(today(reminderTimes([], R, at('2026-12-29T18:30'))), ['19:00', '20:00', '21:00']);
  assert.equal(today(reminderTimes([], R, at('2026-12-29T09:00')))[0], '10:00');
  assert.equal(today(reminderTimes([e('2026-12-29T09:10')], R, at('2026-12-29T15:00')))[0], '15:10');
});
test('알림: 시간대 밖, 새벽에 마신 날', () => {
  assert.deepEqual(today(reminderTimes([e('2026-12-29T20:30')], R, at('2026-12-29T20:31'))), []);
  assert.equal(today(reminderTimes([e('2026-12-29T01:00')], R, at('2026-12-29T01:05')))[0], '09:00');
});
test('알림: 목표를 채우면 그날은 쉬고, 끄면 계속', () => {
  const l = [e('2026-12-29T10:00', 2000)];
  assert.deepEqual(today(reminderTimes(l, R, at('2026-12-29T10:01'), 2000)), []);
  assert.equal(today(reminderTimes(l, { ...R, rest: false }, at('2026-12-29T10:01'), 2000))[0], '11:00');
});
test('알림: 미루기, 끄기, 7일치 개수', () => {
  const now = at('2026-12-29T10:00');
  const l = reminderTimes([], R, now, undefined, at('2026-12-29T11:30'));
  assert.deepEqual(today(l).slice(0, 2), ['11:30', '12:00']);
  assert.deepEqual(reminderTimes([], { ...R, on: false }, now), []);
  assert.ok(reminderTimes([], { ...R, start: '00:00', end: '23:59' }, now).length <= 200);
  assert.equal(dayOf(reminderTimes([], R, now).at(-1)!), '2027-01-04');
  assert.notEqual(windowError('21:00', '09:00'), ''); assert.notEqual(windowError('', '09:00'), '');
  assert.equal(whenLabel(at('2026-12-30T09:00'), now), '내일 오전 9:00');
});

test('백업: 만들고 읽으면 그대로, 두 번 넣어도 늘지 않는다', () => {
  const l = [e('2026-12-29T10:00', 300), e('2026-12-28T10:00', 200)];
  const b = readBackup(JSON.stringify(makeBackup(l, { cups: DEFAULT_CUPS, dailyGoalMl: 2000, caffeine: ['커피'], look: 'dark' }, new Date())));
  assert.deepEqual(b.entries, l); assert.equal(b.settings.dailyGoalMl, 2000); assert.deepEqual(b.settings.cups, DEFAULT_CUPS);
  assert.equal(pickNew(l, b.entries).added.length + pickNew(l, b.entries).newer.length, 0);
  assert.equal(pickNew([l[0]], b.entries).added.length, 1);
  assert.equal(pickNew(l, [{ ...l[0], amountMl: 500, updatedAt: '2026-12-29T12:00:00.000Z' }]).newer.length, 1);
});
test('백업: 다른 파일은 막고 틀린 기록은 건너뛴다', () => {
  assert.throws(() => readBackup('글자')); assert.throws(() => readBackup('[]')); assert.throws(() => readBackup('null'));
  assert.throws(() => readBackup('{"app":"mul-hanjan","version":2,"entries":[]}'), /새로운/);
  const b = readBackup(JSON.stringify({ app: 'mul-hanjan', version: 1, entries: [e('2026-12-29T10:00'), e('2026-02-31T10:00'), e('2026-12-29T25:00'), { ...e('2026-12-29T11:00'), amountMl: '200' }, null, e('2026-12-29T10:00')], settings: { dailyGoalMl: -5, look: 'x', cups: [{ name: '', amountMl: 1 }] } }));
  assert.equal(b.entries.length, 1); assert.equal(b.skipped, 4); assert.deepEqual(b.settings.cups, []); assert.equal(b.settings.dailyGoalMl, undefined); assert.equal(b.settings.look, undefined);
});
