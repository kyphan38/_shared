import assert from 'node:assert/strict';
import test from 'node:test';

import { isPlainClick, normalizePath, samePath } from './tabTransition.ts';

test('normalizePath drops the trailing slash, query and hash', () => {
  assert.equal(normalizePath('/talk/'), '/talk');
  assert.equal(normalizePath('/talk'), '/talk');
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath(''), '/');
  assert.equal(normalizePath('/review/?tab=today#x'), '/review');
});

test('samePath treats trailing slashes as the same page', () => {
  assert.equal(samePath('/talk/', '/talk'), true);
  assert.equal(samePath('/', '/'), true);
  assert.equal(samePath('/now', '/history'), false);
});

test('isPlainClick refuses modifier and non-left clicks', () => {
  const base = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  assert.equal(isPlainClick(base), true);
  assert.equal(isPlainClick({ ...base, metaKey: true }), false);
  assert.equal(isPlainClick({ ...base, ctrlKey: true }), false);
  assert.equal(isPlainClick({ ...base, button: 1 }), false);
});
