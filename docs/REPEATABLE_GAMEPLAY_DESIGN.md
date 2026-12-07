# Repeatable Gameplay: Technical Design

Status: G1 implementation is on `feat/clutch-player-journey`. Automated verification and Reddit playtesting are still pending.

## Why this change is needed

The current game is deliberately limited to one daily session:
- `GET /api/round` returns 409 after three judgments.
- `POST /api/forge` requires three judgments and permits only one forgery per player per generation.
- Human forgery IDs are fixed as `h-{gen}-{userId}`, so a second forgery would overwrite the first.
- `gen:{gen}:u:{userId}:forgeId` stores only one egg ID.
- `getHallOfForgers` ranks individual eggs, not aggregated player performance.
- The client treats `judged >= 3 && forged` as the completed state and sends the player to Your Egg.

These are intentional constraints in the original daily-game design, but they conflict with the agreed repeatable-game vision.

## Proposed repeatable cadence

Keep the current three-investigation rhythm as a **brood cycle**, not a lifetime/daily cap:

1. Investigate three nests.
2. Unlock one forging opportunity.
3. Lay a new egg.
4. Start another brood cycle immediately.
5. Repeat for as long as the generation is active.

The first cycle teaches the game. Later cycles are regular play, not a separate read-only or bonus area.

The shared generation still controls the host signature and evolution boundary. Completing a brood cycle does not close the player's access to investigations or forging. Streak/day completion remains once per generation, regardless of how many cycles the player completes.

## Proposed state model

Keep existing total counters for compatibility and add cycle-specific state.

| State | Purpose |
|---|---|
| `gen:{gen}:u:{uid}:judged` | Total investigations in this generation. |
| `gen:{gen}:u:{uid}:caught` | Total fakes correctly identified in this generation. |
| `gen:{gen}:u:{uid}:cycle` | Current brood cycle number. |
| `gen:{gen}:u:{uid}:cycleJudged` | Investigations completed in the current brood cycle, 0 to 3. |
| `gen:{gen}:u:{uid}:forgeCount` | Number of eggs laid by this player in this generation. |
| `gen:{gen}:u:{uid}:forgeIds` | Hash/set index of every forgery owned by this player in this generation. |
| `gen:{gen}:u:{uid}:forgeId` | Most recently laid egg, retained as a compatibility/latest-egg pointer. |
| `gen:{gen}:u:{uid}:seen` | Forgery IDs already inspected by this player. Keep across brood cycles. |

New forgery IDs must be unique, for example `h-{gen}-{uid}-{sequence}`. Never overwrite an earlier forgery or its inspection stats. Existing fixed IDs are treated as legacy first eggs and added to the ownership index when encountered.

The implementation keeps `judged` as the generation-wide total and adds `cycle` and `cycleJudged` to `Progress`. The Redis helpers are in `src/server/core/keys.ts`; legacy progress is migrated lazily by `getBroodState` in `src/server/core/profile.ts`.

## Investigation pool and repeat protection

- Continue excluding all of the player's own forgery IDs, not just one fixed ID.
- Continue recording each inspected forgery in the generation-wide seen index.
- Do not show the same forgery twice during the normal pool rotation.
- When the unseen pool is exhausted, the server creates a batch of 12 fresh wild-cuckoo eggs with unique IDs. The player can continue even when human activity is low. These generated rivals do not inflate the named-character leaderboard.
- Every new round must retain the existing server-side answer protection and one-answer-only guard.

## Forging and results

- A player can lay one egg after each completed brood cycle.
- Each egg keeps its own identity, owner, creation time, and inspection statistics.
- Your Egg features the latest forgery and returns up to six newest eggs with their individual inspection stats. The UI shows a bounded history of earlier eggs.
- Rival inspection records remain associated with the specific egg they judged.
- Bot/rival identity and personality statistics should aggregate across their eggs where appropriate.

## Hall and competition

The human Hall must rank players, not individual eggs. Aggregate all eligible forgeries belonging to the same author for the generation:
- total inspections,
- total times fooled,
- aggregate fool rate.

Use a minimum-inspection threshold against the aggregated total. One player should occupy at most one Hall position. Keep character-rival standings separate.

Player-to-player rematches and head-to-head histories are later work. Do not imply a rivalry unless actual recorded encounters support it.

## Streaks and generation boundaries

- Completing the first brood cycle can satisfy the existing daily participation/streak condition.
- Further brood cycles and additional eggs in the same generation must not increment the daily streak repeatedly.
- Archive generations remain clearly identified. Archive activity must not change current-generation evolution or current streaks.
- Generation closure and evolution remain independent of how many times a player played.

## Client experience

- The Nest remains the default destination.
- After laying an egg, return the player to the next available investigation rather than a completion screen.
- Your Egg remains accessible from navigation and updates as inspections arrive.
- Hall and Evolution remain optional destinations.
- Show a short instruction for the current action. Do not introduce a dashboard or a long tutorial.

## G1 implementation notes

- `GET /api/round` allows three investigations per brood and requires a forgery before the next brood starts.
- `POST /api/forge` allows one forgery per brood, assigns a unique ID after the first legacy-compatible ID, records ownership, and advances the brood.
- `gen:{gen}:u:{uid}:seen` remains generation-wide so old forgeries are not repeated in later broods.
- The latest egg pointer remains `gen:{gen}:u:{uid}:forgeId`; `forgeIds` and `forgeCount` retain earlier eggs.
- `getHallOfForgers` aggregates all eggs by author before applying the five-inspection threshold.
- The client returns to The Nest after laying an egg and clears the previous reveal before the next brood.
- Legacy players with the original three-nest/one-egg state are migrated into a fresh brood after their first egg.

## G1 acceptance criteria

- [x] A player can complete a second brood cycle in the same generation.
- [x] After laying a second egg, the first egg and its stats still exist.
- [x] A player cannot inspect any of their own eggs, including a stale or manipulated round.
- [x] A player does not inspect the same forgery twice during the normal pool rotation.
- [x] A player can continue when the initial seeded rival pool has been consumed.
- [x] Each judgment is counted exactly once through the existing answer lock.
- [x] A player appears at most once in the human Hall, with aggregated stats.
- [x] Multiple forgery results are visible without turning Your Egg into an unbounded activity feed.
- [x] Streak completion is counted at most once per generation.
- [x] Existing users with the legacy single-forgery key continue to see their original egg and results.
- [x] Typecheck, lint, tests, and build pass on the G1 checkpoint.
- [ ] Reddit playtest confirms the full repeatable loop.

## G3 investigation addition

The client now offers one close look per nest. It compares a selected egg's strongest trait deviation against the four genuine host eggs and returns a non-conclusive clue. The player then chooses whether to accuse that egg. This is intentionally limited to one clue so inspection remains a deduction task rather than a checklist. Automated tests cover strong deviations, matching eggs, and hue wrap-around. Typecheck, lint, tests, and build passed on the G3 checkpoint.

## Explicitly deferred

Do not bundle these into G1:
- event/challenge modes,
- rematch matchmaking or rival history screens,
- mastery achievements and new title thresholds,
- investigation power-ups or consumable tools,
- sound packs or elaborate ambient animation,
- currencies, shops, paid boosts, or loot boxes.

Make the base loop repeatable first. Then add one engagement system at a time.
