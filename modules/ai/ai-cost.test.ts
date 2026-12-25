import assert from 'node:assert/strict';
import test from 'node:test';

import { costUsd, monthKey, pricePerMillion } from './ai-cost.ts';

test('pricePerMillion switches scheduled price tiers at cutoff timestamps', () => {
  const nov2026 = Date.UTC(2026, 10, 15);
  const dec2026 = Date.UTC(2026, 11, 1);
  const jan2027 = Date.UTC(2027, 0, 1);

  assert.deepEqual(pricePerMillion('gemini-4-carbon', nov2026), { input: 2, output: 10 });
  assert.deepEqual(pricePerMillion('gemini-4-carbon', dec2026), { input: 4, output: 20 });
  assert.deepEqual(pricePerMillion('gemini-helium', dec2026), { input: 1.5, output: 7.5 });
  assert.deepEqual(pricePerMillion('gemini-3.8-flash', dec2026), { input: 0.75, output: 3.75 });
  assert.deepEqual(pricePerMillion('gemini-3.8-flash', jan2027), { input: 1.5, output: 7.5 });
  assert.deepEqual(pricePerMillion('text-embedding-004', nov2026), { input: 0.15, output: 0 });
});

test('costUsd bills thinking tokens at output rate', () => {
  const ts = Date.UTC(2026, 10, 29);
  const usd = costUsd(
    'gemini-4-hydrogen',
    { promptTokenCount: 1_000_000, candidatesTokenCount: 100_000, thoughtsTokenCount: 100_000 },
    ts,
  );
  // 1M * $1.5 + 0.2M * $7.5 = 1.5 + 1.5 = $3.0
  assert.equal(usd, 3);
  assert.equal(costUsd('gemini-4-hydrogen', undefined, ts), 0);
});

test('monthKey computes YYYY-MM in UTC+7', () => {
  // 2026-11-30T18:00:00Z is 2026-12-01T01:00:00+07:00
  assert.equal(monthKey(Date.UTC(2026, 10, 30, 18, 0, 0)), '2026-12');
  assert.equal(monthKey(Date.UTC(2026, 10, 30, 16, 0, 0)), '2026-11');
});
