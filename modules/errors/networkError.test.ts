import assert from 'node:assert/strict';
import test from 'node:test';

import { NETWORK_MESSAGE, isNetworkError, userMessage } from './networkError.ts';

function firebaseError(code: string, message: string) {
  return Object.assign(new Error(message), { code });
}

test('fetch network failures from each browser count as network errors', () => {
  for (const msg of [
    'Load failed',
    'Failed to fetch',
    'NetworkError when attempting to fetch resource.',
    'The network connection was lost.',
    'The Internet connection appears to be offline.',
  ]) {
    assert.equal(isNetworkError(new TypeError(msg)), true, msg);
  }
});

test('a user abort is not a network error', () => {
  const abort = new Error('The operation was aborted.');
  abort.name = 'AbortError';
  assert.equal(isNetworkError(abort), false);
  assert.equal(isNetworkError(new DOMException('aborted', 'AbortError')), false);
});

test('other TypeErrors and plain errors are not network errors', () => {
  assert.equal(isNetworkError(new TypeError("Cannot read properties of undefined (reading 'x')")), false);
  assert.equal(isNetworkError(new Error('Load failed')), false);
  assert.equal(isNetworkError(null), false);
  assert.equal(isNetworkError('Load failed'), false);
});

test('Firebase callable connection codes count as network errors', () => {
  assert.equal(isNetworkError(firebaseError('functions/unavailable', 'unavailable')), true);
  assert.equal(isNetworkError(firebaseError('functions/deadline-exceeded', 'deadline-exceeded')), true);
  assert.equal(isNetworkError(firebaseError('functions/internal', 'internal')), true);
  assert.equal(isNetworkError(firebaseError('functions/internal', '')), true);
});

test('functions/internal with server text is a real error', () => {
  assert.equal(isNetworkError(firebaseError('functions/internal', 'Could not check this answer, try again.')), false);
});

test('userMessage shows the clear line for network errors, else the message or fallback', () => {
  assert.equal(userMessage(new TypeError('Load failed'), 'Could not load.'), NETWORK_MESSAGE);
  assert.equal(userMessage(new Error('Quota used up.'), 'Could not load.'), 'Quota used up.');
  assert.equal(userMessage(new Error(''), 'Could not load.'), 'Could not load.');
  assert.equal(userMessage(undefined, 'Could not load.'), 'Could not load.');
});
