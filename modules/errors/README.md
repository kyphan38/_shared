# errors

`reportErrors.ts`: `reportError(app, error)`, `useErrorReporting(app)` and `<ErrorReporter app="..."/>`.
Sends uncaught browser errors to `https://kyphan38.com/api/errors` (sendBeacon, text/plain,
path only, at most 5 per page, nothing on localhost). The hub keeps them 14 days and shows
them on /health.

`networkError.ts` (pure, tested here): `isNetworkError(e)`, `userMessage(e, fallback)` and
`NETWORK_MESSAGE`. A dropped connection (iOS Safari "Load failed", Chrome "Failed to fetch",
Firebase `functions/internal` with the bare "internal", unavailable, deadline-exceeded) maps to
one clear line. `AbortError` is not a network error. `reportError` skips network errors.
