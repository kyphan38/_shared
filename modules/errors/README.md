# errors

`reportErrors.ts`: `reportError(app, error)`, `useErrorReporting(app)` and `<ErrorReporter app="..."/>`.
Sends uncaught browser errors to `https://kyphan38.com/api/errors` (sendBeacon, text/plain,
path only, at most 5 per page, nothing on localhost). The hub keeps them 14 days and shows
them on /health.
