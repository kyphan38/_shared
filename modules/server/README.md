# server

Shared Cloud Functions helpers synced into `functions/src/shared/server/` via the `"functions"` array in `kit.json`.

- `access.ts`: `isAllowed(token, allowedEmail)` checks verified email ownership.
- `ai-cost-log.ts`: `logAiCost` and `logEmbedCost` write monthly totals to `aiUsage/{YYYY-MM}` via `firebase-admin/firestore`.
  Requires `{ "name": "ai", "files": ["ai-cost.ts"] }` in `"functions"` because it imports `../ai/ai-cost.js` (`.js` extension works in both NodeNext ESM and CommonJS Cloud Functions builds).
