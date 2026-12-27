# data

- `useSaveOnLeave.ts`: save a draft when the page hides or unloads. Used by `hodi`, `legi`, `cogi`.
- `useLocalDraft.ts`: `localStorage`-backed React state that removes the key when reset to empty. Used by `fina`, `logi`.
- `draftStorage.ts`: UID-scoped v1 `localStorage` draft envelope with TTL and `minSavedAt` timestamp guard. Used by `cogi`.
- `kept.ts`, `useKept.ts`: state that outlives its screen, so a tab opens with its last content while fresh data loads. In memory only; call `clearKept()` on sign-out and never write from a kept value. Used by `cogi`, `fina`, `logi`, `hub`. noda still has its own older copy (`src/hooks/useKept.ts`).
