import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bumpHint, FULL_UNTIL, hintStage, parseHintCounts, SHORT_UNTIL } from './hint.ts';

test('hintStage transitions from full to short to gone, and respects enabled=false', () => {
  assert.equal(hintStage(1), 'full');
  assert.equal(hintStage(FULL_UNTIL), 'full');
  assert.equal(hintStage(FULL_UNTIL + 1), 'short');
  assert.equal(hintStage(SHORT_UNTIL), 'short');
  assert.equal(hintStage(SHORT_UNTIL + 1), 'gone');
  assert.equal(hintStage(1, false), 'gone');
});

test('parseHintCounts sanitizes stored JSON and drops invalid entries', () => {
  assert.deepEqual(parseHintCounts(null), {});
  assert.deepEqual(parseHintCounts('not-json'), {});
  assert.deepEqual(parseHintCounts('[1,2]'), {});
  assert.deepEqual(parseHintCounts(JSON.stringify({ a: 2.9, b: 0, c: -1, d: '3', e: null })), { a: 2 });
});

test('bumpHint increments until past SHORT_UNTIL then stays stable', () => {
  let counts = parseHintCounts(null);
  for (let i = 0; i < SHORT_UNTIL + 1; i++) {
    counts = bumpHint(counts, 'intro');
  }
  assert.equal(counts.intro, SHORT_UNTIL + 1);
  const next = bumpHint(counts, 'intro');
  assert.equal(next, counts);
});
