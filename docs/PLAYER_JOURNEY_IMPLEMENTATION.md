# Clutch Player Journey Implementation

Base: `main` at `33b99991b6197968e9f92924a4f73942f9e1aa6e`

## Delivery rules
- Every player-facing screen has one clear, short objective.
- Reuse existing server/game systems wherever possible.
- Rivals are presented naturally without NPC labels or false claims that they are real Reddit users.
- Keep the human Hall of Forgers separate from the rival leaderboard.
- Commit each phase separately and verify GitHub Actions as work continues.
- Do not merge or deploy without approval.

## Previous player-journey phases
- [x] Phase 0: Baseline inspection, existing CI confirmed, implementation branch and draft PR created.
- [x] Phase 1: Clear investigation instruction, nest presentation, animated cuckoo mascot and answer feedback.
- [x] Phase 2: Prominent genuine reference nest and clearer forgery editor.
- [x] Phase 3: Named rivals presented without NPC labels; retain distinct rival identities and existing personalities.
- [x] Phase 4: Clear results objective, inspection verdicts, human Hall and separate rival standings.
- [x] Phase 5: Plain-language evolution presentation using the existing generation signature/evolution system.
- [x] Phase 6: Connected player journey, splash copy, responsive scrolling/chart layout and final verification.

## Information architecture and results phases
- [x] IA Phase 0: Audit existing navigation, daily completion rules, result data, Hall ranking data, and evolution presentation.
- [x] IA Phase 1: Clarify completed-day and pre-forgery splash states. Do not imply a completed player can replay the same daily nests.
- [x] IA Phase 1a: Resolve the React set-state-in-effect lint failure by deriving the initial destination from completion state.
- [x] IA Phase 2: Separate personal egg performance from daily investigation progress and clarify the limited rival-verdict feed.
- [x] IA Phase 3: Make the Hall a dedicated community destination with its own human rankings and a separate rivals section.
- [x] IA Phase 4: Keep Evolution focused on generation changes, not rival rankings.
- [x] IA Phase 5: Responsive review and final CI verification.

## CI log
| Checkpoint | Commit | GitHub Actions |
|---|---|---|
| Previous final player journey | `a1c387b` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47857413277) |
| IA Phase 1 | `a8ed692` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47861936717) |
| IA Phase 2 | `eafb052` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862168135) |
| IA Phase 3/4 | `68956bf` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862345172) |
| Corrected navigation and full IA implementation | `948ade1` / `95f7c5a` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47862852332) |

The earlier lint failures all came from the same synchronous state update inside a React effect in `game.tsx`. The final implementation derives the initial destination from completion state and keeps user navigation explicit.

The implementation remains in draft PR #19. It has not been merged or deployed.
