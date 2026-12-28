// Pure parts of browser-smoke.mjs.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Every page of a Next app that needs no parameter; a Vite app has one page. */
export function pagesOf(app) {
  const root = join(app, 'src/app');
  if (!existsSync(root)) return ['/'];
  const pages = [];
  const walk = (dir, url) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (/^[[_@]/.test(e.name) || e.name === 'api') continue;
        walk(join(dir, e.name), /^\(.*\)$/.test(e.name) ? url : `${url}/${e.name}`);
      } else if (/^page\.(tsx|jsx|ts|js)$/.test(e.name)) pages.push(url || '/');
    }
  };
  walk(root, '');
  return [...new Set(pages)].sort();
}

/** How to start the emulators, read from the app's own `emu` script. Functions are left out: they need keys. */
export function emulatorPlan(scripts, has) {
  const emu = scripts.emu ?? '';
  const project = emu.match(/--project (demo-[\w-]+)/)?.[1];
  const only = emu.match(/--only ([\w,]+)/)?.[1]?.split(',').filter((x) => x !== 'functions').join(',');
  if (!scripts['dev:emu'] || !project || !only) return null;
  return {
    project,
    only,
    config: has('firebase.emu.json') ? 'firebase.emu.json' : 'firebase.json',
    rules: has('scripts/rules.mjs') ? ['node', 'scripts/rules.mjs', '--emu'] : ['node', 'scripts/emu-rules.mjs'],
  };
}

const ERROR_SCREEN = /something went wrong|stopped working|could not start|application error|this page could not be found|unhandled runtime error/i;

export function judgePage({ mode, path, landed, status, text, errors, bad }) {
  const why = [];
  if (status >= 400 || status === 0) why.push(`HTTP ${status}`);
  if (text.trim().length < 5) why.push('blank page');
  if (ERROR_SCREEN.test(text)) why.push('shows an error screen');
  if (mode === 'signed-in' && path !== '/login' && landed.replace(/\/$/, '') === '/login') why.push('sent back to login');
  // Console noise is not a failure by itself; an uncaught error or a crashed route is.
  why.push(...errors.filter((e) => !e.startsWith('console:') || /route error|root error/.test(e)), ...bad);
  return { ok: why.length === 0, why: why.join('; ').slice(0, 400) };
}
