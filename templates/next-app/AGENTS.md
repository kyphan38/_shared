# Agent instructions (__APP__)

Workspace rules in `../AGENTS.md` also apply (small files, English in code, no em dash, no co-author, minimal UI copy).

## Git commits

Format: `<type>(<scope>): <summary>`. Commit only. Do not push unless explicitly asked.

## Code layout

- Firestore calls live in `src/lib/`, not in components. Pure logic in `src/lib/` with tests in `test/`.
- `src/shared/` and `public/sw-core.js` come from `_shared` (`ws kit sync`). Do not edit them here.
