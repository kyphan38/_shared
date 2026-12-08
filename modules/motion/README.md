# motion

Pure helpers (`reducedMotion`, `leavingItems`, `sheetShouldClose`, `dragOffset`), `tabTransition` (crossfade on a tab tap, `:root[data-vt="tab"]` in CSS) and the
hooks `usePresence`, `useFlip`, `useIndicator`, following DESIGN.md "Motion".
Each app keeps its own extra helpers in `src/lib/motion.ts` and re-exports these.
Not yet moved: cogi and mora (small differences).
