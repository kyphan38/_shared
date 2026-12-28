// Pure parts of merge-gate.mjs: what changed, whether to merge, and the report.

const OWNER = 'kyphan38';
const BOT = 'dependabot[bot]';

/** Library changes between two package-lock.json files (npm v7+), direct ones first. */
export function lockDiff(before, after, direct = new Set()) {
  const read = (lock) => {
    const m = new Map();
    for (const [path, p] of Object.entries(lock?.packages ?? {})) {
      const name = path.split('node_modules/').pop();
      if (!path || !p.version) continue;
      m.set(name, (m.get(name) ?? new Set()).add(p.version));
    }
    return m;
  };
  const a = read(before);
  const b = read(after);
  const text = (s) => (s ? [...s].sort().join(', ') : '-');
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((name) => ({ name, from: text(a.get(name)), to: text(b.get(name)), direct: direct.has(name) }))
    .filter((d) => d.from !== d.to)
    .sort((x, y) => Number(y.direct) - Number(x.direct) || x.name.localeCompare(y.name));
}

/** Vercel reports "out of builds" as a plain failure. Say so: the code is not at fault. */
export const vercelState = (s) =>
  s.state !== 'success' && /rate limited/i.test(s.description ?? '') ? 'daily build limit reached, not a code problem' : s.state;

/** Reasons not to merge. An empty list means merge. */
export function reasonsToHold({ author, open, onMain, draft, sameRepo, labels, testedSha, headSha, jobs, vercel }) {
  const why = [];
  if (author !== BOT && author !== OWNER) why.push(`author ${author} is not on the allowed list`);
  if (!open) why.push('the PR is already closed');
  if (!onMain) why.push('the PR does not target the main branch');
  if (!sameRepo) why.push('the branch comes from a fork');
  if (draft) why.push('the PR is a draft');
  if (labels.includes('hold')) why.push('the PR has the "hold" label');
  if (testedSha !== headSha) why.push('new commits arrived after these tests');
  if (jobs.length === 0) why.push('no test results found');
  for (const j of jobs) if (j.conclusion !== 'success') why.push(`${j.name}: ${j.conclusion ?? 'not finished'}`);
  if (vercel !== undefined && vercel !== 'success') why.push(`Vercel build: ${vercel}`);
  return why;
}

const cell = (s) => String(s).replaceAll('|', '\\|').replaceAll('\n', ' ').replaceAll('<', '&lt;').replaceAll('@', '@\u200b');

export function report({ merge, hold, headSha, base, baseSha, jobs, vercel, vercelUrl, deps, smoke, files, runUrl, pr }) {
  const lines = [
    merge ? '## Merged automatically: every check passed' : '## Not merged',
    '',
    ...(merge ? [] : [...hold.map((h) => `- ${cell(h)}`), '']),
    `Tested commit \`${headSha.slice(0, 7)}\`, on top of \`${cell(base)}\` at \`${baseSha.slice(0, 7)}\`. [Full logs](${runUrl})`,
    '',
    '### Checks',
    '| Check | Result |',
    '|---|---|',
    ...jobs.map((j) => `| [${cell(j.name)}](${j.url}) | ${j.conclusion ?? 'not finished'} |`),
    `| ${vercelUrl ? `[Vercel build](${vercelUrl})` : 'Vercel build'} | ${vercel} |`,
    '',
  ];
  for (const s of smoke) {
    if (s.skipped) {
      lines.push(`**Browser, ${cell(s.mode)}:** not tested, this app has no emulator setup`, '');
      continue;
    }
    const failed = s.results.filter((r) => !r.ok);
    lines.push(`**Browser, ${cell(s.mode)}:** ${s.results.length - failed.length} of ${s.results.length} passed`, '');
    for (const f of failed) lines.push(`- ${cell(f.name)}: ${cell(f.why)}`);
    if (failed.length) lines.push('');
  }
  if (deps.length) {
    lines.push('### Libraries', '| Library | From | To | |', '|---|---|---|---|');
    for (const d of deps.slice(0, 60)) lines.push(`| ${cell(d.name)} | ${cell(d.from)} | ${cell(d.to)} | ${d.direct ? 'direct' : ''} |`);
    if (deps.length > 60) lines.push('', `And ${deps.length - 60} more.`);
    lines.push('');
  }
  if (files.some((f) => /(^|\/)functions\//.test(f))) {
    lines.push('**Cloud Functions changed.** The merge does not deploy them: run `ws deploy <app> --functions`.', '');
  }
  if (merge) lines.push('### If something breaks', `\`gh pr revert ${pr}\` opens a PR that undoes this one. Faster: roll back to the previous deployment in Vercel.`);
  return lines.join('\n');
}
