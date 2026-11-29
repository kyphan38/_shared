#!/usr/bin/env node
// Checks an app's CSS against DESIGN.md:
// 1. Must define all 8 core page + text tokens (bg, ink, muted, faint in light & dark)
//    and at least one border step (line #e5e5e5/#262626 or line-strong #d4d4d4/#3a3a3a).
//    Card/well tokens (surface, surface-2, sunk) are optional because text-only apps
//    like hodi intentionally omit cards and wells.
// 2. Must not contain off-palette Tailwind zinc/slate tinted grays.
//
//   node bin/theme-check.mjs <css-file> [<css-file> ...]
import { readFileSync } from 'node:fs';

// Core tokens every app needs (page background + ink/muted/faint in light & dark).
export const CORE_TOKENS = [
  '#fafafa',
  '#111111',
  '#171717',
  '#e8e8e8',
  '#555555',
  '#a3a3a3',
  '#8a8a8a',
  '#7a7a7a',
];

export const LINE_PAIRS = [
  ['#e5e5e5', '#262626'],
  ['#d4d4d4', '#3a3a3a'],
];

// Tinted Tailwind zinc/slate grays that violate DESIGN.md neutral R=G=B grays.
export const BANNED_TINTED_GRAYS = [
  '#09090b',
  '#18181b',
  '#27272a',
  '#3f3f46',
  '#52525b',
  '#71717a',
  '#a1a1aa',
  '#d4d4d8',
  '#e4e4e7',
  '#f4f4f5',
  '#020617',
  '#0f172a',
  '#1e293b',
  '#334155',
  '#475569',
  '#64748b',
  '#94a3b8',
  '#cbd5e1',
  '#e2e8f0',
  '#f1f5f9',
  '#f8fafc',
];

export function checkThemeCss(rawCss) {
  // Strip CSS block comments before scanning hex values.
  const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, '').toLowerCase();
  const missing = CORE_TOKENS.filter((c) => !css.includes(c));
  const hasLine = LINE_PAIRS.some(([light, dark]) => css.includes(light) && css.includes(dark));
  if (!hasLine) missing.push('line(#e5e5e5+#262626 or #d4d4d4+#3a3a3a)');
  const banned = BANNED_TINTED_GRAYS.filter((c) => css.includes(c));
  return { ok: missing.length === 0 && banned.length === 0, missing, banned };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0;
  for (const file of process.argv.slice(2)) {
    const res = checkThemeCss(readFileSync(file, 'utf8'));
    if (!res.ok) bad++;
    const notes = [
      res.missing.length ? `missing: ${res.missing.join(' ')}` : '',
      res.banned.length ? `tinted-gray: ${res.banned.join(' ')}` : '',
    ]
      .filter(Boolean)
      .join('  ');
    console.log(`${res.ok ? 'ok  ' : 'FAIL'}  ${file}${notes ? `  ${notes}` : ''}`);
  }
  process.exit(bad ? 1 : 0);
}
