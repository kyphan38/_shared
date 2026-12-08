import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isAllowed } from './access.ts';

test('isAllowed requires verified matching email (case-insensitive)', () => {
  assert.equal(isAllowed({ email: 'Me@X.com', email_verified: true }, 'me@x.com'), true);
  assert.equal(isAllowed({ email: 'me@x.com', email_verified: true }, '  ME@X.COM '), true);
  assert.equal(isAllowed({ email: 'me@x.com', email_verified: false }, 'me@x.com'), false);
  assert.equal(isAllowed({ email: 'other@x.com', email_verified: true }, 'me@x.com'), false);
  assert.equal(isAllowed({}, 'me@x.com'), false);
  assert.equal(isAllowed(undefined, 'me@x.com'), false);
});

test('isAllowed refuses everyone when allowedEmail is empty or whitespace', () => {
  assert.equal(isAllowed({ email: '', email_verified: true }, ''), false);
  assert.equal(isAllowed({ email: 'me@x.com', email_verified: true }, '   '), false);
});
