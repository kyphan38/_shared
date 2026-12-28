#!/usr/bin/env node
// Opens an app in a real browser and fails on anything a visitor would call broken.
//
//   node browser-smoke.mjs --app <dir> --mode build|signed-in --out <dir>
//
// build:     serves the production build, opens /, /login and a page behind sign-in.
// signed-in: starts the Firebase emulators and dev:emu, signs in with the fake account,
//            seeds sample data, runs test:rules when the app has it, opens every page.
//            An app with its own emulator tests (test:emu) runs those instead.
//
// Playwright and firebase-tools are not dependencies of the apps: PW_DIR is a folder where
// `playwright` is installed, FIREBASE_BIN the firebase command.
// Writes <out>/<mode>.json, <mode>.log and a screenshot of each failed page.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { emulatorPlan, judgePage, pagesOf } from './smoke-lib.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const app = resolve(arg('app', '.'));
const mode = arg('mode', 'build');
const out = resolve(arg('out', 'smoke-report'));
const port = Number(arg('port', '3987'));
const base = `http://localhost:${port}`;
mkdirSync(out, { recursive: true });
// Written straight to disk, so nothing is lost when the script exits.
const log = openSync(join(out, `${mode}.log`), 'w');
const pkg = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'));
const scripts = pkg.scripts ?? {};
const children = [];
const results = [];
let skipped = false;

function start(cmd, args) {
  // Own process group, so stop() also ends the servers that npm starts.
  const child = spawn(cmd, args, { cwd: app, detached: true, stdio: ['ignore', log, log] });
  child.on('error', (e) => { child.failure = e.message; });
  children.push(child);
  return child;
}
function stop() {
  for (const c of children) {
    try { process.kill(-c.pid, 'SIGTERM'); } catch { /* already gone */ }
  }
}
function run(name, cmd, args) {
  const env = { ...process.env, PATH: `${join(resolve(process.env.PW_DIR ?? app), 'node_modules/.bin')}:${process.env.PATH}` };
  const r = spawnSync(cmd, args, { cwd: app, env, encoding: 'utf8', timeout: 240_000 });
  writeSync(log, `\n$ ${cmd} ${args.join(' ')}\n${r.stdout ?? ''}${r.stderr ?? ''}`);
  const ok = r.status === 0;
  results.push({ name, ok, why: ok ? '' : (r.stderr || r.stdout || 'failed').trim().split('\n').slice(-3).join(' ').slice(0, 300) });
  return ok;
}
async function waitFor(url, child, seconds) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const ended = child.failure ?? child.exitCode ?? child.signalCode;
    if (ended !== null && ended !== undefined) throw new Error(`server stopped: ${ended}`);
    try { await fetch(url, { signal: AbortSignal.timeout(60_000), redirect: 'manual' }); return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not answer in ${seconds}s`);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
/** Static export: /day -> day.html or day/index.html, like Vercel does. */
function serveStatic(dir) {
  const file = (p) => existsSync(p) && statSync(p).isFile();
  return new Promise((ok) => {
    createServer((req, res) => {
      const path = normalize(decodeURIComponent(new URL(req.url, base).pathname));
      const hit = [join(dir, path), join(dir, path.replace(/\/$/, '') + '.html'), join(dir, path, 'index.html')].find(file);
      const body = hit ?? join(dir, '404.html');
      res.writeHead(hit ? 200 : 404, { 'content-type': TYPES[extname(body)] ?? 'application/octet-stream' });
      res.end(file(body) ? readFileSync(body) : '');
    }).listen(port, ok);
  });
}

async function open(page, path) {
  const errors = [];
  const bad = [];
  const onError = (e) => errors.push(String(e.message ?? e).slice(0, 200));
  const onConsole = (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`); };
  // AI routes need a real Gemini key, which CI never has.
  const onResponse = (r) => { if (r.url().startsWith(base) && !r.url().includes('/api/ai/') && r.status() >= 500) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); };
  page.on('pageerror', onError); page.on('console', onConsole); page.on('response', onResponse);
  let status = 0;
  let text = '';
  try {
    status = (await page.goto(base + path, { waitUntil: 'load', timeout: 90_000 }))?.status() ?? 0;
    // Data and lazy chunks arrive after load.
    await page.waitForTimeout(mode === 'build' ? 1500 : 2500);
    text = await page.evaluate(() => document.body.innerText);
  } catch (e) {
    errors.push(`did not open: ${String(e.message).split('\n')[0].slice(0, 200)}`);
  }
  page.off('pageerror', onError); page.off('console', onConsole); page.off('response', onResponse);
  const landed = new URL(page.url()).pathname;
  const verdict = judgePage({ mode, path, landed, status, text, errors, bad });
  results.push({ name: path, ...verdict });
  if (!verdict.ok) await page.screenshot({ path: join(out, `${mode}${path.replaceAll('/', '_')}.png`) }).catch(() => {});
}

async function main() {
  const { chromium } = createRequire(join(resolve(process.env.PW_DIR ?? app), 'x.js'))('playwright');
  const pages = pagesOf(app);
  if (mode === 'build') {
    const dir = ['out', 'dist'].map((d) => join(app, d)).find(existsSync);
    if (dir) await serveStatic(dir);
    else await waitFor(base, start('npx', ['next', 'start', '-p', String(port)]), 60);
  } else if (scripts['test:emu']) {
    // The app has its own tests against the emulators (mora).
    run('emulator tests', 'npm', ['run', 'test:emu']);
    return;
  } else {
    const plan = emulatorPlan(scripts, (f) => existsSync(join(app, f)));
    if (!plan) { skipped = true; console.log('no emulator setup: pages behind sign-in are not tested'); return; }
    if (!run('emulator rules', plan.rules[0], plan.rules.slice(1))) return;
    const cfg = JSON.parse(readFileSync(join(app, plan.config), 'utf8')).emulators;
    const emu = start(process.env.FIREBASE_BIN ?? 'firebase', ['--config', plan.config, 'emulators:start', '--only', plan.only, '--project', plan.project]);
    for (const name of plan.only.split(',')) await waitFor(`http://127.0.0.1:${cfg[name].port}/`, emu, 120);
    await waitFor(base, start('npm', ['run', 'dev:emu', '--', '-p', String(port)]), 120);
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    if (mode === 'build') {
      for (const p of pages.filter((x) => x === '/' || x === '/login').concat(pages.find((x) => x !== '/' && x !== '/login') ?? [])) await open(page, p);
      return;
    }
    await page.goto(`${base}${pages.includes('/login') ? '/login' : '/'}`, { timeout: 120_000 });
    await page.getByRole('button', { name: /continue with google/i }).click({ timeout: 60_000 });
    await page.getByRole('button', { name: /continue with google/i }).waitFor({ state: 'detached', timeout: 60_000 });
    await page.waitForTimeout(3000);
    results.push({ name: 'sign in', ok: true, why: '' });
    if (scripts.seed) {
      const uid = await page.evaluate((k) => localStorage.getItem(k), `${pkg.name}.uid`);
      run('sample data', 'npm', ['run', 'seed', ...(uid ? ['--', uid] : [])]);
    }
    for (const p of pages.filter((x) => x !== '/login')) await open(page, p);
    // Last: these tests write to the same emulator.
    if (scripts['test:rules']) run('security rules', 'npm', ['run', 'test:rules']);
  } finally {
    await browser.close();
  }
}

try {
  await main();
} catch (e) {
  results.push({ name: 'setup', ok: false, why: String(e.message ?? e).split('\n')[0].slice(0, 300) });
} finally {
  stop();
}
const failed = results.filter((r) => !r.ok);
writeFileSync(join(out, `${mode}.json`), JSON.stringify({ mode, skipped, results }, null, 2));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.why ? `  ${r.why}` : ''}`);
console.log(`${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
