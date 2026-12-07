# Local testing (no Reddit, no upload)

## 1. Automated tests (about 2 seconds)
    npm test
`tests/api.flow.test.ts` and `tests/season.test.ts` call the REAL server routes against an in-memory
Redis (`local/mocks/memoryRedis.ts`). Run them after every change. If a bug shows up on Reddit,
reproduce it here as a failing test first, then fix it.

## 2. Playground (click through the real UI)
    npm run dev:local
Open http://localhost:5173/__dev . Panel buttons:
- switch user (alice, bob, carol, logged out)
- new post (bound) or legacy post (unbound, reproduces the old 409 bug)
- run the daily cycle, simulate a season, reset all data
Then open /splash.html or /game.html. Edits to src/ hot reload; data lives in memory and is
wiped when you stop the server or press Reset.

## What this does NOT cover
Reddit-only behavior: the real webview, permissions, scheduler timing, post creation rights,
real Redis quirks and request limits. After local checks pass, upload once with `npm run dev`
and do a short smoke test there.
