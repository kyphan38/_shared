# data

- `useSaveOnLeave.ts`: save a draft when the page hides or unloads. Used by `hodi`, `legi`, `cogi`.
- `useLocalDraft.ts`: `localStorage`-backed React state that removes the key when reset to empty. Used by `fina`, `logi`.
- `draftStorage.ts`: UID-scoped v1 `localStorage` draft envelope with TTL and `minSavedAt` timestamp guard. Used by `cogi`.
