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

Gameplay G1-G7 code and automated CI are complete:
- Repeatable three-nest brood cycles, multiple eggs per generation, preserved egg history, pool replenishment, self-inspection protection, and player-level Hall aggregation.
- The Nest is the primary home, with a custom-icon game dock, illustrated nest scene, and visible brood progress.
- One close-look deduction clue per nest, followed by a player accusation and reveal.
- Six named rivals, four eggs each, personal encounter records, fresh rematches, and illustrated rival styles.
- A rotating Rival Spotlight challenge with one attempt per generation and a persistent win count.
- Side-by-side previous/current genuine clutches and explanations of actual trait changes.
- Lifetime Detective and Forger mastery tracks with skill-based titles and clear next milestones.

G8 adds custom illustrated rival portraits to the Hall, personal rivalry records, Rival Spotlight banner, verdict reveal, and Your Egg rival-verdict history. Egg selection also has tactile hover/selected feedback with reduced-motion support. Typecheck, lint, tests, and build passed. Reddit playtesting is still required; no live Reddit playtest has been claimed.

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

Implemented event: Rival Spotlight, rotating the featured rival by generation. Future challenge concepts include Perfect Imitation, Brood Panic, Blind Inspection, The Old Nest, and Cuckoo Invasion.

## Next implementation phases

- [x] Gameplay Phase 0: Audit current round/forge limits and document the repeatable brood-cycle model, multi-egg ownership, pool replenishment, player-level Hall aggregation, streak boundaries, and migration compatibility in [REPEATABLE_GAMEPLAY_DESIGN.md](REPEATABLE_GAMEPLAY_DESIGN.md).
- [x] Gameplay Phase 1 (G1) implementation: repeatable three-nest brood cycles, one new egg per cycle, unique multi-egg ownership, unseen-pool replenishment, self-inspection prevention, generation-wide no-repeat tracking, and player-level Hall aggregation. CI passed; Reddit playtest remains pending.

- [x] Gameplay Phase 2 (G2) implementation: The Nest is the default home, the generic top tab bar is replaced with a compact custom-icon game dock, the nest has an illustrated environment, and brood progress is visible. CI passed.
- [x] Gameplay Phase 3 (G3): One-use close-look clue per nest, compared against the genuine host clutch, followed by a player accusation. Tests and CI passed.
- [x] Gameplay Phase 4 (G4): Each named rival has a clutch of eggs; player-specific caught/fooled history, fresh rematch selection, familiar-rival reveal, and rivalry UI are implemented. Tests and CI passed.
- [x] Gameplay Phase 5 (G5): Rival Spotlight challenge rotates by generation, selects a real hidden-rival egg, allows one attempt, reports the outcome, and tracks wins. Tests and CI passed.
- [x] Gameplay Phase 6 (G6): Show previous and current genuine clutches side by side, explain the strongest trait changes, and keep future nests tied to the evolved signature. Tests and CI passed.
- [x] Gameplay Phase 7 (G7): Lifetime Detective and Forger mastery tracks with earned titles, clear next milestones, and accuracy requirements. Tests and CI passed.
- [x] Gameplay Phase 8 (G8) implementation: custom illustrated portraits for all six rivals appear in the Hall, personal rivalry records, challenge, reveal, and egg-verdict history. Egg selection has tactile feedback with reduced-motion support. CI passed; Reddit playtest remains pending.

## CI log

| Checkpoint | Commit | GitHub Actions |
|---|---|---|
| Previous final player journey | `a1c387b` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47857413277) |
| IA Phase 1 | `a8ed692` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47861936717) |
| IA Phase 2 | `eafb052` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862168135) |
| IA Phase 3/4 | `68956bf` | [Lint failed](https://github.com/creeksonJoseph/clutch/actions/runs/47862345172) |
| Corrected navigation and full IA implementation | `948ade1` / `95f7c5a` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47862852332) |
| Gameplay G1 repeatable loop and regression tests | `240a987` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47928261519) |
| Gameplay G2 game shell and illustrated nest | `d5557b1` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47928515348) |
| Gameplay G3 one-look investigation and clue tests | `1eb40c3` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47929074810) |
| Gameplay G4 rival identities, rematches, and personal records | `e63f6f4` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47930137964) |
| Gameplay G5 Rival Spotlight challenge | `ea75fa2` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47930970089) |
| Gameplay G6 visible species evolution | `3042bcd` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47931985020) |
| Gameplay G7 skill mastery | `177e7e4` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47932435980) |
| Gameplay G8 rival portraits and tactile egg interaction | `2f2e058` | [Passed](https://github.com/creeksonJoseph/clutch/actions/runs/47933382666) |

The earlier lint failures came from a synchronous state update inside a React effect in `game.tsx`. The final implementation derives the initial destination from completion state and keeps user navigation explicit.

The gameplay redesign above is approved product direction. G1-G7 have passed typecheck, lint, unit tests, and build. G8 rival portraits are implemented and awaiting CI. A Reddit playtest is still outstanding. PR #19 remains a draft and has not been merged or deployed.
