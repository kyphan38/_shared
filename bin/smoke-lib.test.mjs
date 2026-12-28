import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { emulatorPlan, judgePage, pagesOf } from './smoke-lib.mjs';

test('pagesOf finds pages, drops groups, skips pages with parameters', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'ws-smoke-'));
  try {
    assert.deepEqual(pagesOf(tmp), ['/']);
    for (const d of ['(main)', '(main)/day', 'login', 'exercise/[type]', 'api/x', '(plan)/plan']) {
      mkdirSync(path.join(tmp, 'src/app', d), { recursive: true });
      writeFileSync(path.join(tmp, 'src/app', d, 'page.tsx'), '');
    }
    assert.deepEqual(pagesOf(tmp), ['/', '/day', '/login', '/plan']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('emulatorPlan reads the emu script and leaves functions out', () => {
  const scripts = { 'dev:emu': 'x', emu: 'firebase emulators:start --only auth,firestore,functions --project demo-hodi --import=.d' };
  assert.deepEqual(emulatorPlan(scripts, (f) => f === 'scripts/rules.mjs'), {
    project: 'demo-hodi', only: 'auth,firestore', config: 'firebase.json', rules: ['node', 'scripts/rules.mjs', '--emu'],
  });
  assert.equal(emulatorPlan({ dev: 'next dev' }, () => false), null);
  assert.equal(emulatorPlan({ ...scripts, emu: scripts.emu.replace('demo-hodi', 'kyphan38-hodi-app') }, () => true), null);
});

test('judgePage fails on what a visitor would call broken', () => {
  const ok = { mode: 'signed-in', path: '/day', landed: '/day', status: 200, text: 'Today is Monday', errors: [], bad: [] };
  assert.equal(judgePage(ok).ok, true);
  assert.equal(judgePage({ ...ok, errors: ['console: favicon missing'] }).ok, true);
  const broken = [
    { status: 500 }, { text: ' ' }, { text: 'Something went wrong' }, { text: 'This screen stopped working' }, { landed: '/login' }, { errors: ['x is not a function'] },
    { errors: ['console: [cogi] route error: boom'] }, { bad: ['500 /api/x'] },
  ];
  for (const change of broken) assert.equal(judgePage({ ...ok, ...change }).ok, false, JSON.stringify(change));
  assert.equal(judgePage({ ...ok, mode: 'build', landed: '/login' }).ok, true);
});
