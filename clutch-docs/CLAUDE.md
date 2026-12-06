# CLAUDE.md: rules for building Clutch

You are building "Clutch", a daily Reddit game on Devvit Web (React + Vite + Hono + TypeScript + Redis). The full spec is in `docs/`. This file is the rulebook. If this file and a doc disagree, the doc with the higher number in the `docs/` folder loses; ask nothing, pick the safer option, and record it in `docs/DECISIONS.md`.

## Working style

1. Do not ask the user clarifying questions. Interpret intent, decide, and record the decision in `docs/DECISIONS.md` (one line: date, decision, reason).
2. Work milestone by milestone as listed in `docs/08-build-plan.md`. Do not start a milestone before the previous one passes its acceptance checks.
3. After every milestone: run the quality gate, fix all failures, then `git add -A && git commit -m "M<n>: <short summary>"`.
4. Prefer small files with one job each. Follow the folder tree in `docs/02-architecture.md` exactly. If you must deviate, record why in `docs/DECISIONS.md`.
5. Never leave TODO stubs in finished milestones. If something is cut for time, delete the code path and note it in `docs/DECISIONS.md`.

## Quality gate (run after every milestone)

Read `package.json` first and use the real script names. Typically:

```bash
npm run type-check     # or: npx tsc --noEmit
npm run lint
npm run test           # vitest, added in M0
npm run build
```

All four must pass with zero errors. Fix warnings you introduced.

## Source of truth for Devvit APIs

Devvit changes often. The template in this repo is the source of truth, then `node_modules/@devvit/*` type definitions, then the docs. Before using any Devvit API (`redis`, `reddit`, `context`, `requestExpandedMode`, `navigateTo`, scheduler, menu responses), open its type definition in `node_modules` and confirm the exact function name and argument shape. Do not guess.

Known facts (verified from a working Devvit React game):
- Server is a Hono app. Routes under `/api` are called by the React client. Routes under `/internal` are called by Reddit (menu, triggers, scheduler). All `/internal/` routes receive POST.
- `redis`, `reddit`, `context`, `createServer`, `getServerPort` come from `@devvit/web/server`.
- `requestExpandedMode` comes from `@devvit/web/client`.
- `context.postId` and `context.userId` are available in every request.
- Server bundle is CommonJS (`dist/server/index.cjs`).

## Hard platform constraints

- No third-party network calls from the client. No CDN scripts, no remote fonts, no remote images. Bundle fonts through npm packages (`@fontsource/...`).
- No `localStorage` or `sessionStorage` for game state. All state lives in Redis on the server.
- Redis: use only strings, numbers (`incrBy`), hashes, and sorted sets. Do NOT use Redis sets or lists. There is no key scan, so every collection must have an index key you maintain yourself.
- Server memory is not durable. Never keep game state in module variables.
- Each request should finish in under 2 seconds. Avoid loops that call Redis hundreds of times in one request.
- Do not run `npx devvit publish`.

## Code rules

- TypeScript strict mode. No `any`. Use `unknown` plus validation at the API boundary.
- All code that both client and server need goes in `src/shared/` and must be pure (no Devvit imports, no DOM).
- Every function in `src/shared/` has unit tests in `tests/` (vitest).
- Never trust the client. Validate every request body on the server (see `docs/05-api-spec.md`).
- Never send the answer before the player has answered (see the judge round design in `docs/05-api-spec.md`).
- Random behavior must be seeded (`mulberry32`) so tests are deterministic. Never call `Math.random()` in `src/shared/` or in evolution code. `Math.random()` is allowed only to create a fresh seed for a new round.
- Use named exports. Keep functions under about 60 lines.
- Comments explain why, not what.

## Writing rules (apply to code comments, UI text, docs, commit messages)

- Never use em dashes. Use commas, colons, or a normal hyphen only when really needed.
- UI text is short, plain, and friendly. No exclamation-mark spam. No emoji in the UI.

## Design rules (judges penalize "AI slop")

- The visual identity is defined in `docs/07-ui-spec.md`. Use its tokens. Do not use default component-library looks, default Tailwind palette colors, gradient-purple backgrounds, or generic card grids.
- Everything must fit the viewport with no scrolling: 360x640 phone portrait is the minimum target; also check 412x915 and desktop 1024x768 in the expanded view.
- Minimum tap target 44x44 CSS px. Text contrast at least 4.5:1.
- Respect `prefers-reduced-motion`.

## Definition of done for the whole project

See the final checklist at the bottom of `docs/08-build-plan.md`.
