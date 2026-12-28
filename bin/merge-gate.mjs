#!/usr/bin/env node
// Decides whether a tested PR is merged, and leaves a report on the PR either way.
// Runs in .github/workflows/merge-gate.yml. Never checks out or runs the PR's code.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lockDiff, reasonsToHold, report, vercelState } from './gate-lib.mjs';

const { GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: run, GITHUB_SERVER_URL: server, PR: pr, TESTED_SHA: testedSha, SMOKE_DIR: smokeDir, DRY_RUN } = process.env;
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 << 20 });
const api = (path) => JSON.parse(gh('api', path));
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

async function vercelStatus(sha, tries) {
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(15);
    const s = api(`repos/${repo}/commits/${sha}/status`).statuses.find((x) => x.context === 'Vercel');
    if (s && s.state !== 'pending') return { state: vercelState(s), url: s.target_url };
  }
  return { state: 'not finished', url: '' };
}

function file(path, ref) {
  try { return JSON.parse(gh('api', '-H', 'Accept: application/vnd.github.raw', `repos/${repo}/contents/${path}?ref=${ref}`)); } catch { return null; }
}

const p = api(`repos/${repo}/pulls/${pr}`);
const main = api(`repos/${repo}`).default_branch;
const baseSha = api(`repos/${repo}/commits/${p.base.ref}`).sha;
const files = gh('api', '--paginate', `repos/${repo}/pulls/${pr}/files?per_page=100`, '--jq', '.[].filename').split('\n').filter(Boolean);
// This job is in the list too ("merge / gate"), still running.
const jobs = api(`repos/${repo}/actions/runs/${run}/jobs?per_page=100`).jobs
  .filter((j) => !(j.status === 'in_progress' && j.name.split(' / ').at(-1) === 'gate'))
  .map((j) => ({ name: j.name, conclusion: j.conclusion, url: j.html_url }));

const deps = files.filter((f) => f.endsWith('package-lock.json')).flatMap((f) => {
  const pkg = file(f.replace('package-lock.json', 'package.json'), testedSha);
  const direct = new Set(Object.keys({ ...pkg?.dependencies, ...pkg?.devDependencies }));
  const where = f.includes('functions/') ? ' (functions)' : '';
  return lockDiff(file(f, p.base.sha), file(f, testedSha), direct).map((d) => ({ ...d, name: d.name + where }));
});

/** Written by the job that ran the PR's code, so it may be anything. It only feeds the report. */
function smokeResults() {
  if (!smokeDir || !existsSync(smokeDir)) return [];
  return readdirSync(smokeDir, { recursive: true }).filter((f) => String(f).endsWith('.json')).flatMap((f) => {
    try {
      const s = JSON.parse(readFileSync(join(smokeDir, String(f)), 'utf8'));
      return Array.isArray(s.results) ? [s] : [];
    } catch { return []; }
  });
}
const smoke = smokeResults();

const reasons = (pull, vercel) => reasonsToHold({
  author: pull.user.login, open: pull.state === 'open', onMain: pull.base.ref === main, draft: pull.draft,
  sameRepo: pull.head.repo?.full_name === repo, labels: pull.labels.map((l) => l.name), testedSha, headSha: pull.head.sha, jobs, vercel,
});
// Wait for Vercel only when nothing else stops the merge, then read the PR again: it may have changed.
const early = reasons(p);
const vercel = await vercelStatus(testedSha, early.length === 0 ? 60 : 1);
const hold = reasons(api(`repos/${repo}/pulls/${pr}`), vercel.state);
const details = { headSha: testedSha, base: p.base.ref, baseSha, jobs, vercel: vercel.state, vercelUrl: vercel.url, deps, smoke, files, runUrl: `${server}/${repo}/actions/runs/${run}`, pr };

if (hold.length === 0 && !DRY_RUN) {
  try {
    // --match-head-commit: refuses if someone pushed after the tests.
    // The bot's PR becomes one commit; the owner's commits keep their ids so a local main can fast-forward.
    gh('pr', 'merge', pr, '-R', repo, p.user.login === 'dependabot[bot]' ? '--squash' : '--merge', '--match-head-commit', testedSha);
  } catch (e) {
    hold.push(`GitHub refused the merge: ${String(e.stderr || e.message).trim().split('\n')[0].slice(0, 200)}`);
  }
}
const body = report({ ...details, merge: hold.length === 0, hold });
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, body);
writeFileSync('merge-report.md', body);
if (DRY_RUN) console.log(body);
else {
  try {
    gh('pr', 'comment', pr, '-R', repo, '--body-file', 'merge-report.md');
  } catch (e) {
    // A fork's token cannot comment. The report is still in the run summary.
    console.log(`no comment: ${String(e.stderr || e.message).trim().split('\n')[0]}`);
  }
}
console.log(hold.length ? `held: ${hold.join('; ')}` : 'merged');
