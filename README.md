# Clutch — A Daily Devvit Game

A daily cuckoo-egg forgery game built on Reddit's Devvit Web platform for the Reddit Game of the Day hackathon (Nov 11 – Dec 8, 2026).

## What it is

Clutch is a daily nest-inspection game. Each day (generation), a host bird lays a clutch of eggs — one of which is a cuckoo's forgery. Players inspect three nests, tap the egg they think is fake, then forge their own egg to fool the hosts the next day. The hosts evolve in response to what forgeries get caught, so the difficulty drifts daily.

## Tech stack

- React 19, Tailwind CSS 4, Vite
- Node.js v22 serverless (Devvit), Hono, TRPC-ish API
- Redis for all state (no localStorage)
- Seeded `mulberry32` RNG for deterministic daily content

## Commands

- `npm run dev` — Start a playtest server on Reddit
- `npm run build` — Build client and server
- `npm run deploy` — Upload a new version (private, NOT publish)
- `npm run lint` — Run ESLint
- `npm run test` — Run Vitest tests
- `npm run type-check` — Run TypeScript strict build

## Project structure

```
src/client/   # splash.tsx, game.tsx, components/, state/, api.ts, styles/
src/server/   # index.ts, routes/api.ts, routes/menu.ts, routes/scheduler.ts, routes/triggers.ts, core/
src/shared/   # rng.ts, traits.ts, genome.ts, signature.ts, evolution.ts, copy.ts, types.ts
tests/        # Vitest unit tests
clutch-docs/  # Build spec (01-game-design through 08-build-plan)
progress.md   # Implementation tracking
```

## Hackathon notes

- Do NOT run `npx devvit publish`. Apps stay private for judging.
- Submit to Devpost with your app listing link + demo post link.
- Judging criteria: delightful UX, polish, Reddit-y community feel, daily content.
