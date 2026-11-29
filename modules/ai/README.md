# ai

`ai-cost.ts`: Gemini prices by date, `costUsd`, `monthKey`. Used by fina, logi, hodi,
legi, navi, noda, cogi (`src/lib/ai-cost.ts` re-exports it). The functions copies in hodi,
legi, navi, noda (`functions/src/.../aiCost.ts`) must stay equal: each app has a test.
Change prices here, run `ws kit sync`, copy the file to those functions folders, then
`ws check`. upkeep `checks/costs.ts` compares every copy with `ai-evals/src/prices.json`.
