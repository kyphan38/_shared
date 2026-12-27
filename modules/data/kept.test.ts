import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { clearKept, dropKept, keepValue, keptValue } from './kept.ts';

afterEach(clearKept);

test('gives the last value back, or the first one when nothing is kept', () => {
  assert.equal(keptValue('a', 1), 1);
  keepValue('a', 2);
  assert.equal(keptValue('a', 1), 2);
  assert.equal(keptValue(null, 1), 1);
});

test('keeps null as a real value', () => {
  keepValue('a', null);
  assert.equal(keptValue<number | null>('a', 1), null);
});

test('drops by prefix and clears all', () => {
  keepValue('ex|done', 1);
  keepValue('ex|open', 1);
  keepValue('briefs', 1);
  dropKept('ex|');
  assert.equal(keptValue('ex|done', 0), 0);
  assert.equal(keptValue('ex|open', 0), 0);
  assert.equal(keptValue('briefs', 0), 1);
  clearKept();
  assert.equal(keptValue('briefs', 0), 0);
});
