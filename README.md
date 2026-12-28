# _shared

One source for what the ws/app apps share. Each app keeps its own copy of shared files;
`ws kit sync` copies them from here and `ws kit check` reports an app that drifted.

- `.github/workflows/next-app.yml`: CI every app calls (`uses: kyphan38/_shared/.github/workflows/next-app.yml@main`).
  It also fails an app whose module copies differ from this repo. Then a real browser opens the production
  build and, with the Firebase emulators, every page behind sign-in (`bin/browser-smoke.mjs`).
- `.github/workflows/merge-gate.yml`: merges a PR when every test and the Vercel build passed, and leaves a
  report on the PR either way (`bin/merge-gate.mjs`, rules in `bin/gate-lib.mjs`).
- `bin/kit.mjs`: `sync` / `check` an app's modules (listed in the app's `kit.json`),
  copied to `src/shared/<module>/` (via `"modules"`) and `functions/src/shared/<module>/` (via `"functions"`). Run through `ws kit sync|check [app...]`.
- `modules/*`: voice, motion, day, ai, pwa, auth, data, errors, contracts, server, safety, theme, guide (each has a README).
  An app can take only some files of a module: `{ "name": "auth", "files": ["allowed-user.ts"] }`.
- `npm run check`: runs unit tests (`node --test`) for pure modules and `bin/kit.mjs`.

Public repo: never put keys, tokens or personal data here.
- `templates/next-app`: what `ws new <name>` copies (Tailwind v4, ESLint, auth proxy, DESIGN tokens, anti-flash theme, PWA core, error reporting, error boundaries, Dependabot, Firestore rules template, shared CI, kit, `npm run check`).
- `bin/theme-check.mjs`: an app's CSS against the DESIGN.md colors (`ws theme`).
