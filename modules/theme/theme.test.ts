import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BG_DARK, BG_LIGHT, createThemeStore, parseTheme, themeScript } from './theme.ts';

function mockLocalStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    dump: () => Object.fromEntries(map),
  };
}

test('parseTheme accepts light/dark and falls back to system', () => {
  assert.equal(parseTheme('light'), 'light');
  assert.equal(parseTheme('dark'), 'dark');
  assert.equal(parseTheme('system'), 'system');
  assert.equal(parseTheme(null), 'system');
  assert.equal(parseTheme(undefined), 'system');
  assert.equal(parseTheme('LIGHT'), 'system');
  assert.equal(parseTheme('other'), 'system');
});

test('themeScript builds inline ES5 for valid keys and rejects unsafe keys', () => {
  for (const key of ['logi.theme', 'hub-theme', 'cogi.theme']) {
    const s = themeScript(key);
    assert.ok(s.includes(`localStorage.getItem('${key}')`));
    assert.ok(s.includes('data-theme'));
    assert.ok(s.includes(BG_LIGHT));
    assert.ok(s.includes(BG_DARK));
  }
  for (const bad of ['', "a'b", 'a b', 'a;alert(1)']) {
    assert.throws(() => themeScript(bad));
  }
});

test('createThemeStore reads legacy stored strings, updates DOM and storage, and survives throwing storage', () => {
  const prevStorage = globalThis.localStorage;
  const prevDocument = globalThis.document;
  const prevMatchMedia = globalThis.matchMedia;

  try {
    const ls = mockLocalStorage({ 'logi.theme': 'dark' });
    const attrs = new Map<string, string>();
    const metaValues: string[] = [];
    Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
    Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: false }), configurable: true });
    Object.defineProperty(globalThis, 'document', {
      value: {
        documentElement: {
          setAttribute: (k: string, v: string) => attrs.set(k, v),
          removeAttribute: (k: string) => attrs.delete(k),
        },
        querySelectorAll: () => [{ setAttribute: (_: string, v: string) => metaValues.push(v) }],
      },
      configurable: true,
    });

    const store = createThemeStore('logi.theme');
    assert.equal(store.getServer(), 'system');
    assert.equal(store.get(), 'dark');

    let calls = 0;
    const unsub = store.subscribe(() => {
      calls++;
    });

    store.set('light');
    assert.equal(store.get(), 'light');
    assert.equal(ls.dump()['logi.theme'], 'light');
    assert.equal(attrs.get('data-theme'), 'light');
    assert.equal(metaValues.at(-1), BG_LIGHT);
    assert.equal(calls, 1);

    store.set('system');
    assert.equal('logi.theme' in ls.dump(), false);
    assert.equal(attrs.has('data-theme'), false);
    assert.equal(calls, 2);
    unsub();

    // Safari private mode throws on localStorage access.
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
    const privateStore = createThemeStore('hub-theme');
    assert.equal(privateStore.get(), 'system');
    privateStore.set('dark');
    assert.equal(privateStore.get(), 'dark');
    assert.equal(metaValues.at(-1), BG_DARK);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { value: prevStorage, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: prevDocument, configurable: true });
    Object.defineProperty(globalThis, 'matchMedia', { value: prevMatchMedia, configurable: true });
  }
});
