#!/usr/bin/env node
// Checks that an app's CSS uses every color of the DESIGN.md token table. Apps keep
// their own token names (DESIGN.md), so this checks values, not names.
//
//   node bin/theme-check.mjs <css-file> [<css-file> ...]
//
// Prints one line per file: ok, or the DESIGN colors the file does not contain.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const DESIGN = path.resolve(import.meta.dirname, '..', '..', 'DESIGN.md');
const text = readFileSync(DESIGN, 'utf8');
const table = text.slice(text.indexOf('## Tokens'), text.indexOf('Chart series'));
// Hex colors from the Light and Dark columns (selection rgb() values are left out).
const want = [...new Set([...table.matchAll(/`(#[0-9a-f]{6})`/gi)].map((m) => m[1].toLowerCase()))];

let bad = 0;
for (const file of process.argv.slice(2)) {
  const css = readFileSync(file, 'utf8').toLowerCase();
  const missing = want.filter((c) => !css.includes(c));
  if (missing.length) bad++;
  console.log(`${missing.length ? 'FAIL' : 'ok  '}  ${file}${missing.length ? `  missing: ${missing.join(' ')}` : ''}`);
}
process.exit(bad ? 1 : 0);
