# auth

`AuthGate.tsx` (hodi, legi, navi; uses the app's own `@/contexts/AuthContext`) and
`allowed-user.ts` (noda, cogi). `LoginView.tsx` (`LoginScreen`: name, tagline, page class) for hodi, legi, navi.
The apps sign in three ways (fina/logi: session cookie; hodi/legi/navi: static, client
only; noda/cogi: direct popup or redirect), so `firebase-client`, `AuthContext` and the other
login screens stay per group.
