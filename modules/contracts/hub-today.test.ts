import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isHubFinaLoggedTx,
  isHubHodiLoggedEntry,
  isHubLegiLoggedQuote,
  isHubLogiLoggedActivity,
} from './hub-today.ts';

test('hub-today row filters match each app daily activity rule', () => {
  assert.equal(isHubFinaLoggedTx({ occurredAt: 1000, source: 'web' }), true);
  assert.equal(isHubFinaLoggedTx({ occurredAt: 1000, source: 'import' }), true);
  assert.equal(isHubFinaLoggedTx({ occurredAt: 1000, source: 'allocation' }), false);
  assert.equal(isHubFinaLoggedTx({ occurredAt: 1000, source: 'move' }), false);

  assert.equal(isHubHodiLoggedEntry({ date: '2026-11-29', words: 12 }), true);
  assert.equal(isHubHodiLoggedEntry({ date: '2026-11-29', words: 0 }), false);

  assert.equal(isHubLegiLoggedQuote({ createdAt: 1000, deletedAt: null, kind: 'quote' }), true);
  assert.equal(isHubLegiLoggedQuote({ createdAt: 1000, deletedAt: null, kind: 'question' }), false);
  assert.equal(isHubLegiLoggedQuote({ createdAt: 1000, deletedAt: 2000, kind: 'quote' }), false);

  assert.equal(isHubLogiLoggedActivity({ logicalDate: '2026-11-29', status: 'done', category: 'work' }), true);
  assert.equal(isHubLogiLoggedActivity({ logicalDate: '2026-11-29', status: 'scheduled', category: 'work' }), false);
  assert.equal(isHubLogiLoggedActivity({ logicalDate: '2026-11-29', status: 'done', category: 'sleep' }), false);
});
