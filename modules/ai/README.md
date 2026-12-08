# ai

`ai-cost.ts`: Gemini prices by date, `costUsd`, `monthKey`. Used by fina, logi, hodi,
legi, navi, noda, cogi (`src/lib/ai-cost.ts` re-exports it). The Cloud Functions in
hodi, legi, navi, noda also sync `{ "name": "ai", "files": ["ai-cost.ts"] }` via
`"functions"` in `kit.json` (used by `modules/server/ai-cost-log.ts`).
Change prices here, run `ws kit sync`, then `ws check`.
upkeep `checks/costs.ts` compares every copy with `ai-evals/src/prices.json`.
