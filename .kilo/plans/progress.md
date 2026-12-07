# Clutch implementation progress

## Working rules

- Work phases in order. Commit each phase separately and open a pull request.
- Run typecheck, lint, Vitest, and build in CI for every PR.
- Do not merge PRs or push directly to main without explicit approval.
- Do not run playtest, upload, deploy, or publish from this workflow.
- Verify Devvit API calls against the installed package declarations before adding them.
- No em dashes in source, UI, comments, docs, or commit messages.
- Never send the correct egg index or forged IDs to the client before judgment is recorded.

## Baseline

- Main baseline: `d350df7` (2026-12-07).
- T1 to T8 implementation is present on main.
- T9: PR #14 adds the missing splash loading and retryable error states. Corrected CI passed all four checks.
- T10: PR #13 adds the Hall of Forgers leaderboard, ranks every human forgery, and no longer caps processing at the first 100 records. Corrected CI passed all four checks.
- T11: PR #17 adds the sticky daily discussion comment. Installed `@devvit/web` 0.15.6 declarations were inspected in CI. Its implementation passed all four checks before stacking; the latest T10-based commit passed all four checks.
- T12: PR #18 updates lifetime profile counters and syncs user flair only when a tier changes. It handles both the judge and the human forger. Its implementation passed all four checks before stacking; the latest T11-based commit passed all four checks.
- T13: PR #15 adds deterministic evolution and bot behavior tests. The first full Vitest run exposed weak judge-skill separation. Bot judge scoring now normalizes deviations by trait spread, and the test compares identical seeded trials. Corrected CI passed all four checks.
- T14: PR #16 removes dead code and completes the documentation audit. Its cleanup passed all four checks before stacking; the latest T13-based commit passed all four checks. The final cleanup and handoff commit passed all four CI checks.

## PR merge order

Merge in this order: PR #14 -> PR #13 -> PR #17 -> PR #18 -> PR #15 -> PR #16. Each later PR is stacked on the preceding phase branch. Do not merge out of order.

## Phase status

| Phase | Scope | Status |
|---|---|---|
| T1 | ScrawlPad drawing overlay | Implemented on main |
| T2 | Four host eggs from init | Implemented on main |
| T3 | Post generation binding | Implemented on main |
| T4 | Idempotent daily cycle | Implemented on main |
| T5 | Simulated season and bot population | Implemented on main |
| T6 | Judge reveal polish and accessibility | Implemented on main |
| T7 | Result card, polling, subscribe flow | Implemented on main |
| T8 | Evolution history strip | Implemented on main |
| T9 | Splash loading and error states | PR #14 |
| T10 | Hall of Forgers leaderboard | PR #13 |
| T11 | Sticky daily post comment | PR #17 |
| T12 | User flair updates after tier changes | PR #18 |
| T13 | Evolution and bot tests | PR #15 |
| T14 | Remove dead stubs, audit constants and logs, final text audit | PR #16 |

## Verified Devvit declarations

The CI runner installed `@devvit/web`, `@devvit/reddit`, and `devvit` at version 0.15.6.

- `Post.addComment(opts: Readonly<CommentSubmissionOptions>): Promise<Comment>`
- `Comment.distinguish(makeSticky?: boolean): Promise<void>`
- `RedditClient.setUserFlair(options: SetUserFlairOptions): Promise<void>`
- `SetUserFlairOptions` requires `subredditName` and `username`; `text` is optional.

## Remaining manual checks

- Splash and game at 360x640, 412x915, and 1024x768.
- Inline feed rendering and expanded game transition.
- Hall of Forgers with at least six inspections per human forgery.
- Install, daily cycle, and sticky comment behavior in a Devvit test subreddit.
- User flair updates for each tier transition, including a tier change caused by another player fooling an egg.
- Full mobile run in the official Reddit app with a second account.

## Final quality gate

- `npm run test:types`
- `npm run lint`
- `npm run test`
- `npm run build`
- Search source, UI, comments, and docs for em dashes and unintended console logging.
- Confirm no unused evolution stub or unused constants remain.
- Do not run `npm run dev`, `devvit playtest`, `devvit upload`, `npm run deploy`, or `devvit publish` in this workflow.


## Visual cleanup: strip back gameplay UI

- Branch: `design/strip-back-game-ui`.
- Removed decorative card borders, tinted backgrounds, rounded containers, and repeated row dividers from the Hall, evolution, Your Egg, mastery, and statistics views.
- Simplified the bottom dock and legacy journey navigation to use a restrained active underline instead of filled navigation containers.
- Kept visual treatments that communicate gameplay or identity: the nest scene, egg artwork, rival portraits, compact primary actions, and the cuckoo speech bubble.
- Simplified forge reference area, feature tabs, drawing controls, and Spotlight presentation without changing gameplay state or API behavior.
- No deploy, upload, or playtest performed. Automated checks are pending CI.
