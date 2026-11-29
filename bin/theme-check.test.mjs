import assert from 'node:assert/strict';
import test from 'node:test';

import { checkThemeCss } from './theme-check.mjs';

const VALID_MINIMAL = `
:root {
  --bg: #fafafa;
  --ink: #171717;
  --muted: #555555;
  --faint: #8a8a8a;
  --line: #d4d4d4;
}
:root[data-theme="dark"] {
  --bg: #111111;
  --ink: #e8e8e8;
  --muted: #a3a3a3;
  --faint: #7a7a7a;
  --line: #3a3a3a;
}
`;

test('checkThemeCss accepts minimal paper/strong-line apps and ignores comments', () => {
  const res = checkThemeCss(`${VALID_MINIMAL}\n/* old zinc #18181b in comment is ignored */`);
  assert.equal(res.ok, true);
  assert.deepEqual(res.missing, []);
  assert.deepEqual(res.banned, []);
});

test('checkThemeCss flags missing core tokens, missing line step, and tinted zinc/slate grays', () => {
  const withZinc = `${VALID_MINIMAL}\n.nav { background: #18181b; color: #64748b; }`;
  const r1 = checkThemeCss(withZinc);
  assert.equal(r1.ok, false);
  assert.deepEqual(r1.banned, ['#18181b', '#64748b']);

  const noLine = VALID_MINIMAL.replace('#d4d4d4', '#ffffff').replace('#3a3a3a', '#1a1a1a');
  const r2 = checkThemeCss(noLine);
  assert.equal(r2.ok, false);
  assert.equal(r2.missing.length, 1);
});
