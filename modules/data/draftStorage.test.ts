import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clearLocalDraft, draftKey, readLocalDraft, writeLocalDraft } from './draftStorage.ts';

function mockLS() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
}

test('draftStorage writes, reads, enforces TTL and minSavedAt, and clears safely', () => {
  const prev = globalThis.localStorage;
  try {
    const ls = mockLS();
    Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });

    const key = draftKey('cogi', 'u1', 'quick');
    assert.equal(key, 'cogi.draft.v1.u1.quick');

    writeLocalDraft(key, { answer: 'hello' }, 1_000);
    assert.deepEqual(readLocalDraft<{ answer: string }>(key, { now: 2_000 }), {
      v: 1,
      savedAt: 1_000,
      data: { answer: 'hello' },
    });

    // Drops expired drafts beyond TTL and deletes the key.
    assert.equal(readLocalDraft(key, { ttlMs: 500, now: 2_000 }), null);
    assert.equal(ls.getItem(key), null);

    // Enforces minSavedAt (H2 timestamp guard).
    writeLocalDraft(key, { takeaway: 'stale' }, 5_000);
    assert.equal(readLocalDraft(key, { minSavedAt: 6_000, now: 7_000 }), null);
    assert.deepEqual(readLocalDraft(key, { minSavedAt: 4_000, now: 7_000 })?.data, { takeaway: 'stale' });

    // Clears malformed JSON and wrong envelope versions.
    ls.setItem(key, JSON.stringify({ v: 2, savedAt: 1, data: {} }));
    assert.equal(readLocalDraft(key, { now: 7_000 }), null);
    assert.equal(ls.getItem(key), null);

    ls.setItem(key, '{bad');
    assert.equal(readLocalDraft(key, { now: 7_000 }), null);
    assert.equal(ls.getItem(key), null);

    writeLocalDraft(key, { a: 1 }, 5_000);
    clearLocalDraft(key);
    assert.equal(readLocalDraft(key, { now: 7_000 }), null);

    // Survives throwing storage in Safari private mode.
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => {
          throw new Error('SecurityError');
        },
      },
      configurable: true,
    });
    writeLocalDraft(key, { a: 1 }, 5_000);
    assert.equal(readLocalDraft(key, { now: 7_000 }), null);
    clearLocalDraft(key);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { value: prev, configurable: true });
  }
});
