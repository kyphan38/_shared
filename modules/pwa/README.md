# pwa

- `sw.ts`, `ServiceWorkerRegistrar.tsx`: register `/sw.js` in production only. Used by fina,
  logi, hodi, legi, navi, cogi (noda keeps its own, basePath-aware).
- `public/sw-core.js`: the service worker. Each app's `public/sw.js` only sets `self.SW`
  (version, pages, assets, static and skipped paths, trailing slash, offline fallback) and
  calls `importScripts('/sw-core.js')`; fina and logi add their push handlers after it.
  Used by hub, fina, logi, hodi, legi, navi. noda and cogi (network-first) and mora (Vite)
  keep their own.
