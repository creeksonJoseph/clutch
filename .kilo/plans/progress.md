# Clutch — Implementation Progress

## Context

Building "Clutch", a daily Reddit game on Devvit Web (React 19, Vite, Hono, TypeScript, Redis). Full spec is in `clutch-docs/01`–`08`. Rulebook: `clutch-docs/CLAUDE.md`. Hackathon: Reddit Game of the Day, Nov 11 – Dec 8 2026. Do NOT run `npx devvit publish`.

## Ground rules (from CLAUDE.md)

- No em dashes anywhere (UI, docs, comments, commit messages). Use hyphens or commas.
- No `localStorage`/`sessionStorage`; all state in Redis.
- Redis: strings, numbers (`incrBy`), hashes, sorted sets only. No sets/lists, no key scanning.
- Seeded RNG (`mulberry32`) for shared code and evolution. `Math.random()` only for fresh round seeds.
- TypeScript strict, no `any`, named exports, functions under ~60 lines.
- No third-party network calls from client. Fonts via `@fontsource`.
- Every screen must fit the viewport with no scrolling (360×640 minimum).
- Minimum tap target 44×44 px. Text contrast ≥ 4.5:1. Respect `prefers-reduced-motion`.
- `devvit.json` name is already `clutch-nest-game` — keep it.

## Current state

- `devvit.json` exists with name `clutch-nest-game` but is missing the `scheduler` block and has wrong menu items (has "Example form", missing "run a simulated season").
- `src/client/`: `game.html`, `game.tsx`, `splash.html`, `splash.tsx`, `global.ts`, `index.css`, `hooks/useCounter.ts`, `module.d.ts`
- `src/server/`: `index.ts`, `routes/api.ts`, `routes/forms.ts`, `routes/menu.ts`, `routes/triggers.ts`, `core/post.ts`
- `src/shared/`: `api.ts` only
- No `tests/` directory. No `src/server/core/{keys,generation,forgeries,rounds,profile,evolution,bots,simulate}.ts`. No `src/shared/{constants,rng,traits,genome,signature,copy,types}.ts`. No client components (`EggSvg`, `Nest`, `Clutch`, `JudgeScreen`, `ForgeScreen`, `ScrawlPad`, `ResultCard`, `TellHint`, `EvolutionStrip`).

## Milestones (from clutch-docs/08-build-plan.md)

| # | Milestone | Status |
|---|-----------|--------|
| M0 | Scaffold | pending |
| M1 | Shared core (rng, constants, traits, genome, signature, copy, types) | pending |
| M2 | Egg renderer and gallery (EggSvg, Clutch) | pending |
| M3 | Server data layer (keys, generation, forgeries, rounds, profile, evolution, bots) | pending |
| M4 | Judge flow end to end (/api/init, /api/round, /api/judge, Nest, JudgeScreen, TellHint, useGame, api.ts) | pending |
| M5 | Forge flow (/api/forge, ForgeScreen, ScrawlPad, sliders, tabs) | pending |
| M6 | Result card, streaks, titles (/api/results, ResultCard, /api/subscribe, polling) | pending |
| M7 | Daily cycle, evolution, simulation (runDailyCycle, closeGeneration, post.ts, internal routes, menu items, install trigger, simulate, EvolutionStrip) | pending |
| M8 | Splash, polish, accessibility (splash screen, loading/error/empty states, archive mode, viewport checks) | pending |
| M9 | Deploy and submit (npm run deploy, install to subreddit, simulated season, demo post, Devpost submission) | pending |

## devvit.json changes needed (before M0 acceptance)

Add to existing `devvit.json`:
1. `scheduler` block with `daily-cycle` task at cron `1 0 * * *` → `/internal/scheduler/daily-cycle`
2. Replace menu items with Clutch spec: "Clutch: post today's nest" → `/internal/menu/post-create`, "Clutch: run a simulated season" → `/internal/menu/fast-forward`
3. Keep name `clutch-nest-game`, keep existing `dir`/`entry` values

## Quality gate (after every milestone)

```
npm run type-check   # tsc --build
npm run lint         # eslint 'src/**/*.{ts,tsx}'
npm run test         # vitest run
npm run build        # vite build
```

All four must pass with zero errors.

## Implementation plan (for execution-capable agent)

### M0: Scaffold
1. Read template `package.json` scripts, `devvit.json`, `src/client`, `src/server`, `src/shared`. Record real script names in `docs/DECISIONS.md`.
2. Remove template demo code (counter example) but keep working wiring (Hono app, `/api/init` pattern, menu, trigger, entrypoints).
3. Create folder tree from `docs/02-architecture.md` (empty files with one-line exports so they compile).
4. Install: `npm i @fontsource/fraunces @fontsource/dm-sans` and `npm i -D vitest`. Add `test` script (`vitest run`).
5. Write `tokens.css` from `docs/07-ui-spec.md` and import it.
6. Update `devvit.json` per `docs/02-architecture.md` (scheduler block, corrected menu items).
7. Create `docs/DECISIONS.md`.
Acceptance: quality gate passes; `npm run dev` playtest shows splash with `Clutch` in Fraunces on paper background, expanded view opens.

### M1: Shared core
Implement `src/shared/`: `rng.ts`, `constants.ts`, `traits.ts`, `genome.ts`, `signature.ts`, `copy.ts`, `types.ts`.
Tests: all six from `docs/03`, plus `copy.tellText` tests (all 20 trait/direction combos, non-empty, no em dashes).
Acceptance: `npm run test` green; `computeRef` under 100 ms.

### M2: Egg renderer and gallery
Implement `EggSvg.tsx` and `Clutch.tsx` per `docs/03` §3.7.
Add dev-only `?gallery` route in `game.tsx` showing 12 host eggs, 12 bot forgeries at skill 0.9, 12 at skill 0.2.
Acceptance: host eggs look like a family; skill 0.2 clearly off; skill 0.9 hard to tell apart. Remove/hide gallery before M9.

### M3: Server data layer
Implement `src/server/core/`: `keys.ts`, `generation.ts`, `forgeries.ts`, `rounds.ts`, `profile.ts`, `evolution.ts`, `bots.ts`, plus `redisClient.ts` re-export for mocking.
Create `tests/fakeRedis.ts` (in-memory, same method names/async signatures). Mock `@devvit/web/server` in tests.
Tests: `getOrCreateSignature(0)` and `(3)`; `seedBots` idempotent under `Promise.all`; `pickForgery` excludes seen/own; double-answer returns 409; `completeDay` streak rules; evolution tests from `docs/06`.
Acceptance: all green; scripted session for 5 fake users ends with consistent counters.

### M4: Judge flow end to end
Implement routes `GET /api/init`, `GET /api/round`, `POST /api/judge`. Client: `api.ts`, `useGame.ts`, `Nest.tsx`, `JudgeScreen.tsx`, `TellHint.tsx`, reveal animations per `docs/07`. Stub forge/result screens.
Acceptance: post opens → splash → Play opens game; nest 1 within 1s; picking reveals correctly; 3 nests complete; refresh mid-nest returns same nest; double-tap doesn't double-count; two tabs answering same round → second gets error; network tab never contains `correctIndex` before judge response; first nest is easy for new account.

### M5: Forge flow
Implement `POST /api/forge`, `ForgeScreen.tsx`, `ScrawlPad.tsx`, sliders, tabs per `docs/07`.
Acceptance: fits 360×640 without scrolling; finger drawing works on phone without scrolling page; laying egg twice → 409; forging before 3 nests → 409; invalid eggs (NaN, 9 strokes) rejected with 400.

### M6: Result card, streaks, titles
Implement `GET /api/results`, `ResultCard.tsx`, `POST /api/subscribe` (`reddit.subscribeToCurrentSubreddit()`), comments button via `navigateTo`, 20s polling with count-up animation.
Acceptance: opening post after finishing goes to result card; two accounts update each other's egg stats; streak: day N → day N+1 = streak 2; skip day → streak 1.

### M7: Daily cycle, evolution, simulation
Implement `runDailyCycle`, `closeGeneration`, `post.ts`, three internal routes, both menu items, install trigger, `simulate.ts`, `EvolutionStrip.tsx`.
Acceptance: mod menu "run a simulated season" creates 5 past generations with catch rates 0.25–0.85 and a post whose note describes an evolution step; `InitResponse.history` returns 5 items with `simulated: true`; daily cycle twice → no duplicate bots/signatures; post creation works with stickied comment (or skipped silently); scheduler cron registered.

### M8: Splash, polish, accessibility
Splash per `docs/07`; loading/error/empty states; archive mode (old posts playable, Archive pill, no streak change, `lateArchive` forgeries); accessibility checklist; onboarding check (fresh user starts in 10s); viewport checks 360×640, 412×915, 768×1024, 1280×720; remove gallery route and `console.log` noise.
Acceptance: complete manual run on phone in official Reddit app and desktop, with second account on other device.

### M9: Deploy and submit
`npm run deploy` (private upload, NOT publish). Create/use public subreddit. `npx devvit install <SubredditName>`. Run "Clutch: run a simulated season" menu item. Approve mod queue posts. Pin demo post with how-to comment. Verify from non-moderator account on mobile. Find app listing URL. Submit Devpost with app listing link + demo post link. Submit ≥6 hours before deadline.

## Risks

- `devvit.json` menu/scheduler changes require `npm run deploy` to register; test in playtest subreddit first.
- Devvit API method names may differ from docs — verify against `node_modules/@devvit/*` type definitions before use (per CLAUDE.md).
- Archive mode must not update streaks or influence evolution (`lateArchive` flag).
- Bots must fill the gap so the game works solo for judges.

## Open questions

- None. All specs are in `clutch-docs/`. Proceed M0 → M9 in order.

## How to use progress.md

Check off each milestone as its acceptance checks pass. Record decisions in `docs/DECISIONS.md` (one line: date, decision, reason). After each milestone, run the quality gate, fix failures, then commit: `git add -A && git commit -m "M<n>: <short summary>"`.

## T1-T14 handoff status (2026-12-07)

- T1-T8: implementation commits are present on main; see the commit history and docs/DECISIONS.md. Their final manual acceptance checks remain separate from CI.
- T9: the main branch already had the /api/init splash, four deterministic host eggs with wobble, title, copy, generation pill, and the three login/progress button states. The interrupted Kilo run had not completed the quality gate. This follow-up branch adds the specified ghost-nest loading state and retryable error state. T9 remains pending until CI passes.
- T10: Hall of Forgers is implemented separately in PR #13 and awaits CI.
- T11-T14: not yet completed. Devvit API type verification is required before sticky-comment and flair calls.

Quality gate scripts from package.json are npm run test:types, npm run lint, npm run test, and npm run build. Do not run playtest, upload, deploy, or publish in this workflow.
