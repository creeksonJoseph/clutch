# 02 - Architecture

## Stack (all provided by the Devvit React template)

- **Client:** React + Vite + TypeScript, runs in a webview inside the Reddit post.
- **Server:** Hono on Node, compiled to CommonJS, hosted by Reddit.
- **Database:** Reddit-hosted Redis, imported from `@devvit/web/server`.
- **Scheduler:** Devvit scheduler (cron) calls a server endpoint every day.
- **Tests:** vitest (add it in M0: `npm i -D vitest`).
- **Fonts:** `@fontsource/fraunces` and `@fontsource/dm-sans`, bundled (no remote fonts).

There is nothing to deploy yourself. `npm run dev` uploads and playtests, `npm run deploy` uploads a version, `npx devvit install <subreddit>` installs it.

## Two views of one post

`devvit.json` defines two entrypoints:

- `default` (inline, `splash.html`): the small preview in the feed. Light, fast, one button.
- `game` (expanded, `game.html`): the full game. Opened with `requestExpandedMode(event, 'game')`.

Both are separate React apps that call the same server API.

## Folder tree (create exactly this)

```
clutch/
  CLAUDE.md
  devvit.json
  docs/                       (this pack + DECISIONS.md)
  tests/                      (vitest, mirrors src/shared and src/server/core)
  src/
    shared/                   (pure TypeScript, used by client and server)
      constants.ts            limits, epoch date, counts
      rng.ts                  mulberry32, gaussian, hashString
      traits.ts               TRAITS table, extractTraits, zScore
      genome.ts               Egg type, buildEgg, validateEgg, makeStroke
      signature.ts            Signature type, startSignature, sampleParams, computeRef, hostClutch
      copy.ts                 tell phrases, titles, UI strings
      types.ts                API request/response types
    server/
      index.ts                Hono app wiring (from template)
      routes/
        api.ts                /api/* for the client
        menu.ts               /internal/menu/*
        scheduler.ts          /internal/scheduler/*
        triggers.ts           /internal/triggers/*
      core/
        keys.ts               all Redis key builders
        generation.ts         getOrCreateGeneration, post<->gen mapping
        forgeries.ts          store, fetch, and pick forgeries
        rounds.ts             create and answer judge rounds
        profile.ts            streaks, lifetime stats, titles
        evolution.ts          evolve(prevSignature, results) -> newSignature
        bots.ts               botForgery, botJudge
        simulate.ts           fast-forward simulation
        post.ts               createPost (daily post + stickied comment)
    client/
      splash.html  splash.tsx
      game.html    game.tsx
      api.ts                  typed fetch wrappers
      state/useGame.ts        one hook holding screen state
      components/
        EggSvg.tsx            draws one egg
        Nest.tsx              5 eggs in a nest, tap handling, reveal
        Clutch.tsx            small strip of host eggs
        JudgeScreen.tsx
        ForgeScreen.tsx
        ScrawlPad.tsx         pen overlay for scrawl strokes
        ResultCard.tsx
        TellHint.tsx
        EvolutionStrip.tsx    generation history mini chart
      styles/tokens.css  styles/app.css
```

If the template already has similar files, adapt them in place rather than creating duplicates.

## devvit.json (merge into the template's file, keep its existing `dir` and `entry` values)

```json
{
  "$schema": "https://developers.reddit.com/schema/config-file.v1.json",
  "name": "clutch-eggs",
  "post": {
    "dir": "dist/client",
    "entrypoints": {
      "default": { "inline": true, "entry": "splash.html" },
      "game": { "entry": "game.html" }
    }
  },
  "server": { "dir": "dist/server", "entry": "index.cjs" },
  "menu": {
    "items": [
      {
        "label": "Clutch: post today's nest",
        "description": "Create the post for the current generation",
        "location": "subreddit",
        "forUserType": "moderator",
        "endpoint": "/internal/menu/post-create"
      },
      {
        "label": "Clutch: run a simulated season",
        "description": "Simulate 5 generations with wild cuckoos to build evolution history",
        "location": "subreddit",
        "forUserType": "moderator",
        "endpoint": "/internal/menu/fast-forward"
      }
    ]
  },
  "triggers": { "onAppInstall": "/internal/triggers/on-app-install" },
  "scheduler": {
    "tasks": {
      "daily-cycle": {
        "endpoint": "/internal/scheduler/daily-cycle",
        "cron": "1 0 * * *"
      }
    }
  }
}
```

`cron "1 0 * * *"` means every day at 00:01 UTC (03:01 in Nairobi). If a Reddit API call fails with a permission error, check the `permissions` section of the Devvit config docs and add what is needed.

## Time model

- `EPOCH_UTC = Date.UTC(2026, 11, 7)` (Dec 7 2026, months start at 0 so 11 is December). Generation number `gen = Math.floor((now - EPOCH_UTC) / 86400000)`. Generation 0 is Dec 7.
- Always use UTC. Never use the player's local time.
- A post is permanently bound to the generation it was created for (`post:{postId}:gen`).

## Request flows

### A. Opening a post
1. Client calls `GET /api/init`.
2. Server reads `context.postId`, looks up `gen`, loads the signature (creating it lazily if missing), builds the 4-egg host clutch deterministically from `gen`, loads the player's progress and egg stats, and returns everything the screen needs.

### B. Judging a nest
1. Client calls `GET /api/round` (starts a round).
2. Server picks a forgery (see `06`), builds 4 host eggs plus the forgery, shuffles, stores `{correctIndex, forgeId, userId}` under a random `roundId`, and returns only the 5 shuffled eggs and `roundId`.
3. Client calls `POST /api/judge {roundId, pick}`.
4. Server atomically marks the round answered, records stats, and returns the reveal (correct index, caught flag, tell hint, forgery stats).

### C. Forging
1. Client calls `POST /api/forge {egg}` after 3 judged nests.
2. Server validates and clamps the egg, stores it, indexes it, updates streak and profile, returns the new egg id.

### D. Daily cycle (scheduler at 00:01 UTC)
1. Close generation `gen-1`: read its forgeries and results, run `evolve`, store the new signature for `gen`.
2. Seed 24 bot forgeries for `gen`.
3. Create today's post and its stickied comment.

### E. Moderator fast-forward
Simulates 5 generations using bot forgers and bot judges so the evolution history has real data before judges arrive. Marked `simulated: true` in summaries.

## Error handling rules

- Every route has try/catch and returns `{ status: 'error', message }` with a proper HTTP code (400 bad input, 401 not logged in, 404 missing, 409 already done).
- The client shows a friendly retry state for any failed call (see `07-ui-spec.md`).
- Logged-out users: Reddit lets people view posts without logging in. If `context.userId` is missing, `/api/init` returns `loggedIn: false` and the client shows the host clutch plus a "Log in to play" message. No other endpoint works without a user.

## Performance budget

- `/api/init`: at most 12 Redis calls.
- `/api/round`: at most 15 Redis calls.
- `/api/judge`: at most 12 Redis calls.
- Evolution job: may read all forgeries of a generation (limit 500 per generation; if more, take the 500 with the most inspections).
