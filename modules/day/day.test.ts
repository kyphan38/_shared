import assert from 'node:assert/strict';
import test from 'node:test';

import { DAY_START_HOUR, addDays, dayOf, diffDays, isDayId, monthDay, parseDay } from './day.ts';

test('dayOf applies 04:00 local cutoff so 01:30 belongs to previous day', () => {
  assert.equal(DAY_START_HOUR, 4);
  const lateNight = new Date(2026, 10, 29, 1, 30, 0).getTime();
  const afterCutoff = new Date(2026, 10, 29, 4, 5, 0).getTime();
  assert.equal(dayOf(lateNight), '2026-11-28');
  assert.equal(dayOf(afterCutoff), '2026-11-29');
});

test('isDayId rejects malformed and impossible calendar dates', () => {
  assert.equal(isDayId('2026-11-29'), true);
  assert.equal(isDayId('2026-02-29'), false);
  assert.equal(isDayId('2026-13-01'), false);
  assert.equal(isDayId('2026-1-1'), false);
  assert.equal(isDayId(null), false);
});

test('addDays, diffDays, parseDay, and monthDay round-trip across month boundaries', () => {
  assert.equal(addDays('2026-11-29', 2), '2026-12-01');
  assert.equal(addDays('2026-12-01', -2), '2026-11-29');
  assert.equal(diffDays('2026-11-29', '2026-12-05'), 6);
  assert.equal(monthDay('2026-11-29'), '11-29');
  assert.equal(parseDay('2026-11-29').getHours(), 12);
});
