# Clutch implementation progress

Last reconciled: 2026-12-07

## Working rules

- Work in T1-T14 order. Do not claim a task complete until its implementation and quality gate pass.
- After each task, run the repository's actual quality scripts and commit the task separately.
- No em dashes in UI, comments, docs, or commit messages.
- No localStorage or sessionStorage. Redis collections use indexed hashes or sorted sets, never key scans.
- Seeded RNG for shared logic and evolution. Math.random only for fresh round seeds and simulation sampling where specified.
- Verify exact Devvit API declarations in node_modules before adding calls.
- Never run npm run dev, devvit playtest, devvit upload, npm run deploy, or devvit publish in this workflow.

## Repository baseline

- Main head at handoff: d350df7 (Kilo handoff commit).
- Package scripts: npm run test:types, npm run lint, npm run test, npm run build.
- CI for main head d350df7 passed all four checks: workflow 47773066424.
- Full game implementation and T1-T8 phase commits are present on main. Manual Reddit-app and viewport acceptance checks are not implied by CI.

## T1-T14 status

| Task | Status | Notes |
|---|---|---|
| T1 | Implemented | ScrawlPad and ForgeScreen integration are present in the pushed implementation. |
| T2 | Implemented | Init returns the four-egg host clutch. |
| T3 | Implemented | Post generation binding is present. |
| T4 | Implemented | Daily cycle uses an idempotency marker. |
| T5 | Implemented | Simulated season implementation is present. |
| T6 | Implemented | Judge reveal polish and reduced-motion behavior are present. |
| T7 | Implemented | Result card polling, counters, subscribe flow, and archive indicator are present. |
| T8 | Implemented | EvolutionStrip is present. |
| T9 | PR #14, CI green | Main already had /api/init, four host eggs, wobble, copy, generation pill, button states, and correct HTML titles. The interrupted Kilo run had not completed its gate and left loading/error states incomplete. PR #14 adds the ghost-nest loading state and retryable error state. CI workflow 47775077091 passed type-check, lint, unit tests, and build. Manual inline viewport checks remain. |
| T10 | PR #13, CI green | Hall of Forgers implementation is in PR #13. CI workflow 47774479043 passed type-check, lint, unit tests, and build. |
| T11 | Pending | Sticky comment API must be verified against the installed Devvit type declarations before implementation. |
| T12 | Pending | User flair API must be verified against the installed Devvit type declarations before implementation. |
| T13 | Pending | Add the remaining server/core behavior tests, including evolution, bots, simulation, routes, and idempotency coverage. |
| T14 | Pending | Remove the unused server/core/evolution.ts stub, audit unused constants and console logging, and run the final em-dash and quality-gate checks. |

## Open verification

- T9 still needs manual rendering checks at 360x640, 412x915, and 1024x768, plus an inline-feed check.
- T10 leaderboard should be exercised with at least six human inspections to verify qualification and ranking.
- T11 and T12 cannot safely be implemented from this GitHub-only environment because the installed node_modules declarations are not exposed here. Do not guess API names or signatures.
- Keep PRs #13 and #14 separate until reviewed. Do not merge or push directly to main as part of these task branches.

## Final gate

Run in order using package.json scripts:
```bash
npm run test:types
npm run lint
npm run test
npm run build
```

Never run playtest, upload, deploy, or publish under the current slow-network constraint.
