# Clutch Player Journey Implementation

Base: `main` at `33b99991b6197968e9f92924a4f73942f9e1aa6e`

## Delivery rules

- Every player-facing screen has one clear, short objective.
- The Nest is the home and primary play destination, not a dashboard.
- Reuse existing server/game systems wherever possible.
- Rivals are presented naturally without NPC labels or false claims that they are real Reddit users.
- Keep the human Hall of Forgers separate from the rival leaderboard.
- Commit each implementation phase separately and verify GitHub Actions as work continues.
- Do not merge or deploy without approval.
- Keep the game playable after introductory milestones. A completed daily set must not become a permanent read-only state.

## Implemented player-journey phases

- [x] Phase 0: Baseline inspection, existing CI confirmed, implementation branch and draft PR created.
- [x] Phase 1: Clear investigation instruction, nest presentation, animated cuckoo mascot and answer feedback.
- [x] Phase 2: Prominent genuine reference nest and clearer forgery editor.
- [x] Phase 3: Named rivals presented without NPC labels; retain distinct rival identities and existing personalities.
- [x] Phase 4: Clear results objective, inspection verdicts, human Hall and separate rival standings.
- [x] Phase 5: Plain-language evolution presentation using the existing generation signature/evolution system.
- [x] Phase 6: Connected player journey, splash copy, responsive scrolling/chart layout and final verification.

## Implemented information architecture phases

- [x] IA Phase 0: Audit existing navigation, daily completion rules, result data, Hall ranking data, and evolution presentation.
- [x] IA Phase 1: Clarify completed-day and pre-forgery splash states.
- [x] IA Phase 1a: Resolve the React set-state-in-effect lint failure by deriving the initial destination from completion state.
- [x] IA Phase 2: Separate personal egg performance from daily investigation progress and clarify the limited rival-verdict feed.
- [x] IA Phase 3: Make the Hall a dedicated community destination with its own human rankings and a separate rivals section.
- [x] IA Phase 4: Keep Evolution focused on generation changes, not rival rankings.
- [x] IA Phase 5: Responsive review and final CI verification.

## Current implementation limitations

Gameplay Phase G1 now implements repeatable three-investigation brood cycles. After each brood, the player can lay another egg and is returned to The Nest. Generation-wide investigation totals remain intact, each egg has its own ID and inspection stats, old eggs are retained, and the rival pool replenishes when unseen eggs run out. The Hall now aggregates multiple eggs into one human player entry. G1 is awaiting CI and Reddit playtesting before it is marked complete.

The existing named rivals, automated inspections, human Hall, separate rival board, and generation evolution are foundations. Rich rival histories, rematches, events, mastery achievements, investigation tools, and deeper environmental animation have not yet been implemented.

## Agreed gameplay direction

Clutch is a repeatable competitive evolutionary deception game. Completing the introductory three investigations is a milestone, not an exit condition.

The target loop is:
1. Investigate a nest and identify a suspicious egg.
2. Receive a satisfying reveal and a useful explanation.
3. Study genuine host eggs and forge an imitation.
4. Let human players and familiar rivals inspect it.
5. Return to discover grounded outcomes and improve.
6. Contribute to a shared evolution that changes future gameplay.
7. Continue playing through new nests, forging opportunities, challenges, and events.

Product priorities:
1. Repeatable investigation and forging after the introductory set.
2. Make The Nest feel like an immersive game home, not a dashboard.
3. Improve egg interactions and verdict/reveal moments.
4. Make familiar rivals and player rematches meaningful.
5. Add rotating daily challenges and community events.
6. Make evolution visibly and mechanically affect the ecosystem.
7. Add mastery titles and achievements tied to demonstrated skill.

Potential challenge/event concepts: Perfect Imitation, Brood Panic, Blind Inspection, The Old Nest, and Cuckoo Invasion. These are ideas, not implemented features.

## Next implementation phases

- [x] Gameplay Phase 0: Audit current round/forge limits and document the repeatable brood-cycle model, multi-egg ownership, pool replenishment, player-level Hall aggregation, streak boundaries, and migration compatibility in [REPEATABLE_GAMEPLAY_DESIGN.md](REPEATABLE_GAMEPLAY_DESIGN.md).
- [ ] Gameplay Phase 1 (G1): Code implemented on this branch. Automated CI and Reddit playtesting must pass before completion. The implementation supports multiple three-nest brood cycles, one new egg per cycle, unique multi-egg ownership, unseen-pool replenishment, self-inspection prevention, generation-wide no-repeat tracking, and player-level Hall aggregation.

- [ ] Gameplay Phase 2: Rework The Nest as the immersive home screen. Make the next playable activity obvious and remove dead-end completion states.
- [ ] Gameplay Phase 3: Improve investigation feedback and reveal moments. Keep clues understandable and useful.
- [ ] Gameplay Phase 4: Deepen rival identities using real behaviour and recorded encounters. Explore player rematches without fabricating history.
- [ ] Gameplay Phase 5: Add a first rotating challenge/event with a clear rule and meaningful gameplay variation.
- [ ] Gameplay Phase 6: Connect evolution to visible changes in host eggs and actual future difficulty.
- [ ] Gameplay Phase 7: Add skill-based mastery milestones and achievements.
- [ ] Gameplay Phase 8: Cohesive visual polish, motion, accessibility, and full journey verification.

## CI log

| Checkpoint | Commit | GitHub Actions |
|---|---|---|
| Previous final player journey | `a1c387b` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47857413277) |
| IA Phase 1 | `a8ed692` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47861936717) |
| IA Phase 2 | `eafb052` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862168135) |
| IA Phase 3/4 | `68956bf` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862345172) |
| Corrected navigation and full IA implementation | `948ade1` / `95f7c5a` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47862852332) |

The earlier lint failures came from a synchronous state update inside a React effect in `game.tsx`. The final implementation derives the initial destination from completion state and keeps user navigation explicit.

The gameplay redesign above is approved product direction. G1 code is implemented but remains unverified until the current CI run and a Reddit playtest pass. G2-G8 are not implemented. PR #19 remains a draft and has not been merged or deployed.
