import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const KIT = path.resolve(import.meta.dirname, 'kit.mjs');

test('kit.mjs syncs selected modules, skips README and test files, and detects drift', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'ws-kit-test-'));
  try {
    writeFileSync(
      path.join(tmp, 'kit.json'),
      JSON.stringify({
        modules: ['day', 'contracts', { name: 'pwa', files: ['public/sw-core.js'] }],
      }),
    );

    execFileSync('node', [KIT, 'sync', tmp]);

    // Synced source and public files exist with generated header.
    const dayCopy = path.join(tmp, 'src', 'shared', 'day', 'day.ts');
    assert.equal(existsSync(dayCopy), true);
    assert.match(readFileSync(dayCopy, 'utf8'), /^\/\/ Generated from _shared\/modules\/day\/day\.ts/);
    assert.equal(existsSync(path.join(tmp, 'src', 'shared', 'contracts', 'hub-today.ts')), true);
    assert.equal(existsSync(path.join(tmp, 'public', 'sw-core.js')), true);

    // Tests, READMEs, and unselected files stay out of app copies.
    assert.equal(existsSync(path.join(tmp, 'src', 'shared', 'day', 'day.test.ts')), false);
    assert.equal(existsSync(path.join(tmp, 'src', 'shared', 'day', 'README.md')), false);
    assert.equal(existsSync(path.join(tmp, 'src', 'shared', 'pwa', 'sw.ts')), false);

    // Clean check exits 0.
    execFileSync('node', [KIT, 'check', tmp]);

    // Drift exits 1 and names the drifted file.
    writeFileSync(dayCopy, '// local edit\n');
    assert.throws(
      () => execFileSync('node', [KIT, 'check', tmp], { encoding: 'utf8' }),
      (err) => {
        assert.equal(err.status, 1);
        assert.match(String(err.stdout), /differs\s+src\/shared\/day\/day\.ts/);
        return true;
      },
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
