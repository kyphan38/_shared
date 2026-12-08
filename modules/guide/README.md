# guide

Fading hint logic (`hint.ts`) and per-device `localStorage` store (`hint-store.ts`, storing `<app>.hints` and `'on' | 'off'` in `<app>.hints.on`).

Used by `cogi` and `navi`. Each app keeps its own `Hint.tsx` component with app-specific Tailwind token classes per `DESIGN.md`.
