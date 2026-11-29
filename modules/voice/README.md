# voice

`useRecorder({ maxMs })`: MediaRecorder with a level meter, mistap drop (under 400ms),
cancel at any time (also while the browser asks for the mic), and a take kept at the time
limit until `stop()` sends it or `cancel()` drops it. Returns base64 audio, nothing stored.

Used by hodi (3 min), legi (2 min), logi (30 s) through each app's `src/hooks/useRecorder.ts`.
noda and cogi still have their own recorders (different call shapes); move them here next.
