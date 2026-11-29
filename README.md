# _shared

One source for what the ws/app apps share. Each app keeps its own copy of shared files;
`ws kit sync` copies them from here and `ws kit check` reports an app that drifted.

- `.github/workflows/next-app.yml`: CI every app calls (`uses: kyphan38/_shared/.github/workflows/next-app.yml@main`).

Public repo: never put keys, tokens or personal data here.
