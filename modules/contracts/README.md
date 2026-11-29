# contracts

Cross-repo Firestore contracts shared between `hub` and source apps (`fina`, `hodi`, `legi`, `logi`).

- `hub-today.ts`: the exact fields and row filters `hub` `/api/today` reads from each app's Firestore. Synced into `hub` and all four source apps so breaking a field fails `tsc` locally.
