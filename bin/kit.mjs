#!/usr/bin/env node
// Copies shared modules into an app, or checks that the app's copies still match.
//
//   node bin/kit.mjs sync  <app-dir>   write src/shared/<module>/* from modules/<module>/*
//   node bin/kit.mjs check <app-dir>   exit 1 when a copy differs or is missing
//
// <app-dir>/kit.json lists the modules: { "modules": ["voice", { "name": "auth", "files": ["allowed-user.ts"] }] }
// A plain name takes every file of the module; an object takes only the files listed.
// Test files (*.test.*) and README.md stay in _shared. modules/<m>/public/* goes to <app>/public/.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const [cmd, appArg] = process.argv.slice(2);
if (!['sync', 'check'].includes(cmd) || !appArg) {
  console.error('usage: kit.mjs sync|check <app-dir>');
  process.exit(2);
}
const appDir = path.resolve(appArg);
const configFile = path.join(appDir, 'kit.json');
if (!existsSync(configFile)) {
  console.error(`no kit.json in ${appDir}`);
  process.exit(2);
}
const { modules = [] } = JSON.parse(readFileSync(configFile, 'utf8'));

const header = (mod, file) => `// Generated from _shared/modules/${mod}/${file}. Edit there, then run: ws kit sync\n`;

let drift = 0;
for (const entry of modules) {
  const mod = typeof entry === 'string' ? entry : entry.name;
  const only = typeof entry === 'string' ? null : new Set(entry.files ?? []);
  const srcDir = path.join(ROOT, 'modules', mod);
  if (!existsSync(srcDir)) {
    console.error(`unknown module ${mod}`);
    process.exit(2);
  }
  // Files in modules/<mod>/public/ go to the app's public/ (served as they are, e.g. sw-core.js).
  const items = readdirSync(srcDir).flatMap((f) =>
    f === 'public' ? readdirSync(path.join(srcDir, 'public')).map((p) => `public/${p}`) : [f],
  );
  for (const file of items) {
    if (file === 'README.md' || /\.test\.[jt]sx?$/.test(file)) continue;
    if (only && !only.has(file)) continue;
    const want = header(mod, file) + readFileSync(path.join(srcDir, file), 'utf8');
    const target = file.startsWith('public/') ? path.join(appDir, file) : path.join(appDir, 'src', 'shared', mod, file);
    const outDir = path.dirname(target);
    const have = existsSync(target) ? readFileSync(target, 'utf8') : null;
    const rel = path.relative(appDir, target);
    if (have === want) {
      console.log(`same     ${rel}`);
    } else if (cmd === 'check') {
      console.log(`${have === null ? 'missing ' : 'differs '} ${rel}`);
      drift++;
    } else {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(target, want);
      console.log(`written  ${rel}`);
    }
  }
}
process.exit(drift ? 1 : 0);
