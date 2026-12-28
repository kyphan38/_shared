import assert from 'node:assert/strict';
import test from 'node:test';
import { lockDiff, reasonsToHold, report, vercelState } from './gate-lib.mjs';

const good = {
  author: 'dependabot[bot]', open: true, onMain: true, draft: false, sameRepo: true, labels: [], testedSha: 'a'.repeat(40), headSha: 'a'.repeat(40),
  jobs: [{ name: 'check', conclusion: 'success', url: 'u' }], vercel: 'success',
};

test('merges only when everything passed', () => {
  assert.deepEqual(reasonsToHold(good), []);
  const bad = [
    { author: 'stranger' }, { draft: true }, { open: false }, { onMain: false }, { sameRepo: false }, { labels: ['hold'] }, { headSha: 'b'.repeat(40) },
    { jobs: [] }, { vercel: 'failure' }, { vercel: 'pending' },
    ...['failure', 'skipped', 'cancelled', null].map((conclusion) => ({ jobs: [...good.jobs, { name: 'browser', conclusion }] })),
  ];
  for (const change of bad) assert.equal(reasonsToHold({ ...good, ...change }).length, 1, JSON.stringify(change));
});

test('lockDiff lists changed, added and removed libraries, direct ones first', () => {
  const lock = (o) => ({ packages: { '': { version: '1.0.0' }, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [`node_modules/${k}`, { version: v }])) } });
  assert.deepEqual(
    lockDiff(lock({ a: '1.0.0', b: '1.0.0', gone: '1.0.0', same: '2.0.0' }), lock({ a: '1.0.1', b: '2.0.0', '@x/new': '1.0.0', same: '2.0.0' }), new Set(['b'])),
    [
      { name: 'b', from: '1.0.0', to: '2.0.0', direct: true },
      { name: '@x/new', from: '-', to: '1.0.0', direct: false },
      { name: 'a', from: '1.0.0', to: '1.0.1', direct: false },
      { name: 'gone', from: '1.0.0', to: '-', direct: false },
    ],
  );
});

test('the report says why, what changed and how to undo', () => {
  const base = {
    headSha: 'abcdef1234', base: 'main', baseSha: '1234567890', jobs: good.jobs, vercel: 'success', vercelUrl: 'v', runUrl: 'r', pr: '7',
    deps: [{ name: 'firebase', from: '1', to: '2', direct: true }], files: ['functions/package-lock.json'],
    smoke: [{ mode: 'signed-in', results: [{ name: '/day', ok: false, why: 'blank page' }] }],
  };
  const merged = report({ ...base, merge: true, hold: [] });
  assert.match(merged, /Merged automatically/);
  assert.match(merged, /\| firebase \| 1 \| 2 \| direct \|/);
  assert.match(merged, /gh pr revert 7/);
  assert.match(merged, /--functions/);
  const held = report({ ...base, merge: false, hold: ['browser: failure'] });
  assert.match(held, /Not merged/);
  assert.match(held, /- browser: failure/);
  assert.match(held, /\/day: blank page/);
  assert.doesNotMatch(held, /gh pr revert/);
});

test('a Vercel build limit is named and still holds the PR', () => {
  const limited = vercelState({ state: 'failure', description: 'Deployment rate limited — retry in 24 hours.' });
  assert.match(limited, /build limit/);
  assert.equal(reasonsToHold({ ...good, vercel: limited }).length, 1);
  assert.equal(vercelState({ state: 'failure', description: 'Build failed' }), 'failure');
  assert.equal(vercelState({ state: 'success', description: 'Deployment has completed' }), 'success');
});
