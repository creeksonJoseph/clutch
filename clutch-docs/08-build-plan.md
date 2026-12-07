# 08 - Build plan

Order matters. Each milestone ends with: quality gate green, acceptance checks pass, git commit. Time boxes assume Claude Code does the typing and you review and playtest.

Calendar (Nairobi time): today Dec 6 evening, M0 to M3. Dec 7: M4 to M7. Dec 8: M8, M9, submit before evening. The Devpost deadline is Dec 9 5:00am, but do not use the last night.

## M0: Scaffold (about 45 min)

Tasks:
1. Read the template: `package.json` scripts, `devvit.json`, `src/client`, `src/server`, `src/shared`. Write the real script names into `docs/DECISIONS.md`.
2. Remove the template's demo code (counter example) but keep the working wiring (Hono app, `/api/init` pattern, menu, trigger, entrypoints).
3. Create the folder tree from `02-architecture.md` (empty files are fine for now, with a one-line export so they compile).
4. Install: `npm i @fontsource/fraunces @fontsource/dm-sans` and `npm i -D vitest`. Add a `test` script (`vitest run`).
5. Write `tokens.css` from `07-ui-spec.md` and import it.
6. Update `devvit.json` per `02-architecture.md` (keep the app name already registered).
7. Create `docs/DECISIONS.md`.

Acceptance:
- Quality gate passes (an empty test file with one passing test is fine).
- `npm run dev` playtest shows the splash with the text `Clutch` in Fraunces on paper background, and the expanded view opens.

## M1: Shared core (about 3 h)

Implement everything in `03-genome-and-signature.md`: `rng.ts`, `constants.ts`, `traits.ts`, `genome.ts`, `signature.ts`, `copy.ts` (tell phrases, titles), `types.ts` (all types from `05`).

Tests: all six listed in `03`, plus tests for `copy.tellText` (all 20 trait and direction combos return a non-empty string without em dashes).

Acceptance:
- `npm run test` green.
- `computeRef` runs in under 100 ms (log the timing once in a test).

## M2: Egg renderer and gallery (about 2 h)

Implement `EggSvg.tsx` per `03` section 3.7 and `Clutch.tsx`.

Add a dev-only route: when the URL has `?gallery`, `game.tsx` renders a grid showing: 12 host eggs from the start signature, then 12 bot forgeries at skill 0.9, then 12 at skill 0.2. This is for you to eyeball.

Acceptance:
- Host eggs look like a family (same style, small variation). Skill 0.2 forgeries are clearly off. Skill 0.9 are hard to tell apart. If not, tune the numbers in `06` (bot error scale) and record it in `DECISIONS.md`.
- Eggs look hand-painted and attractive. If speckles look like uniform dots, add per-speckle opacity variation (0.6 to 1.0) and slight ellipse stretch.
- Remove the gallery route (or hide it behind `import.meta.env.DEV`) before M9.

## M3: Server data layer (about 3 h)

Implement `keys.ts`, `generation.ts`, `forgeries.ts`, `bots.ts` (forger and seeding), `rounds.ts`, `profile.ts`, `evolution.ts` as specified in `04` and `06`.

Testing without Devvit: create `tests/fakeRedis.ts`, an in-memory object implementing only the Redis methods listed in `04` with the same names and async signatures. In tests use `vi.mock('@devvit/web/server', ...)` to return it. Core modules must import `redis` only from one place (`src/server/core/redisClient.ts`, which re-exports it) so the mock is a one-line swap.

Tests required:
- `getOrCreateSignature(0)` creates and stores a signature; calling it twice returns equal data.
- `getOrCreateSignature(3)` with nothing stored lazily creates generations 0, 1, 2, 3 in order.
- `seedBots(gen)` creates 24 forgeries once, even when called twice in parallel (`Promise.all`).
- `pickForgery` never returns a forgery already seen or the player's own egg.
- Answering a round twice returns the 409 path the second time.
- `completeDay` streak rules (consecutive, gap, same day, archive).
- Evolution tests from `06`.

Acceptance: all green, and a scripted test plays a whole session for 5 fake users against the fake Redis and ends with consistent counters (`shown` totals equal judgments recorded).

## M4: Judge flow end to end (about 3 h)

Implement routes `GET /api/init`, `GET /api/round`, `POST /api/judge` and the client: `api.ts`, `useGame.ts`, `Nest.tsx`, `JudgeScreen.tsx`, `TellHint.tsx`, reveal animations per `07`. Stub the forge and result screens with a simple "Forge coming next" text.

Acceptance (manual, in the playtest subreddit):
- Opening the post shows the splash; Play opens the game; nest 1 appears within 1 second.
- Picking an egg reveals correctly; the 3 nests complete; refresh mid-nest returns the same nest (same eggs, same order).
- Double tapping one egg does not count twice. Open the post in two browser tabs and answer the same round in both: the second gets an error message, not a double count.
- The network tab never contains `correctIndex` before a judge response.
- First nest is easy for a new account (bot with low skill).

## M5: Forge flow (about 3 h)

Implement `POST /api/forge`, `ForgeScreen.tsx`, `ScrawlPad.tsx`, sliders, tabs per `07`.

Acceptance:
- Everything fits in 360x640 without scrolling.
- Drawing with a finger works on a phone (test on a real phone in the Reddit app) and does not scroll the page.
- Laying an egg twice returns 409 with the friendly message.
- Forging before 3 nests returns 409.
- Invalid eggs sent with curl or the browser console (NaN, 9 strokes) are rejected with 400.

## M6: Result card, streaks, titles (about 2.5 h)

Implement `GET /api/results`, `ResultCard.tsx`, `POST /api/subscribe` (calls `reddit.subscribeToCurrentSubreddit()`; verify the name in the types), the comments button via `navigateTo`, and 20 second polling with count-up animation.

Acceptance:
- Opening the post after finishing goes straight to the result card.
- Playing from two different Reddit accounts (use a second account) updates each other's egg stats.
- Streak: finish on day N, then change the system by calling `completeDay` in a test or a temporary mod menu action to simulate day N+1 and confirm streak 2; skip a day and confirm 1.

## M7: Daily cycle, evolution, simulation (about 4 h)

Implement `runDailyCycle`, `closeGeneration`, `post.ts`, the three internal routes, both menu items, the install trigger, and `simulate.ts`. Build `EvolutionStrip.tsx`.

Acceptance:
- Mod menu `Clutch: run a simulated season` creates 5 past generations with believable catch rates (0.25 to 0.85) and then a post whose note describes an evolution step.
- `InitResponse.history` returns 5 items with `simulated: true` and the strip draws hollow dots.
- Triggering the daily cycle twice does not create duplicate bots or duplicate signatures (atomic flags).
- Creating a post works and a stickied comment appears (or is skipped silently if the API refuses it).
- Scheduler cron is registered (confirm in the playtest logs or the app dashboard on developers.reddit.com).

## M8: Splash, polish, accessibility (about 4 h)

1. Splash per `07` (eggs wobble, button states, logged out state).
2. Loading, error, empty states per `07`.
3. Archive mode: old posts remain playable; `Archive` pill; no streak change; forgeries flagged `lateArchive`.
4. Accessibility checklist from `07` section 7.6.
5. Onboarding check: show the first screen of a fresh account to a friend who has never seen the game. If they cannot start in 10 seconds without a question, simplify the text.
6. Viewport checks: 360x640, 412x915, 768x1024, 1280x720. No scroll, no overlap.
7. Remove the gallery route and any `console.log` noise.

Acceptance: complete manual run on a phone in the official Reddit app and on desktop, with a second account on the other device.

## M9: Deploy and submit (about 2 h)

1. `npm run deploy` (uploads a private version). Do NOT run `npx devvit publish`.
2. Create or use the public subreddit. Install: `npx devvit install <SubredditName>` (no `r/`).
3. Open the subreddit as moderator, run the menu item `Clutch: run a simulated season`. This also creates a post.
4. Approve the app's posts in the mod queue (new app accounts are often held).
5. Pin the demo post. Add a pinned comment: `How to play: tap the cuckoo's fake in 3 nests, then forge your own egg. Your egg's stats update as others play. Wild cuckoos (computer players) keep the nests full.`
6. Check from a different, non-moderator account that the demo post is public and playable on a phone.
7. Find the app listing URL: `https://developers.reddit.com/apps/<your-app-name>` (confirm it opens).
8. Devpost submission fields:
   - App listing link (step 7).
   - Demo post link (the pinned post).
   - Description, suggested text: `Clutch is a daily game where players are cuckoos and hosts. Spot the forged egg in 3 nests, then forge your own. Each day's host eggs evolve based on which traits gave forgeries away, so the community plays out a real evolutionary arms race.`
   - Mention that it is not a port (leave the Best Ported Daily Game category unticked).
   - Optional: complete Reddit's developer feedback survey (separate prize).
9. Submit at least 6 hours before the deadline.

## If you run behind: cut in this order

1. Hall of Forgers (`board`).
2. Reddit user flair.
3. Stickied comment.
4. Subscribe button.
5. Evolution chart (keep only the text note).
6. Scrawl tab (drop `scrawlCount`, `scrawlLength`, `scrawlWobble` from `TRAITS` and from bots; the game still works with 7 traits).

Never cut: judge flow, forge flow, result card, evolution, bots, archive mode, viewport fit.

## Final definition of done

- [ ] Quality gate green (type-check, lint, test, build).
- [ ] A new player completes a full session in about 90 seconds with no instructions beyond on-screen hints.
- [ ] Works alone: with zero other humans the game is fully playable (bots).
- [ ] No scrolling at 360x640 in any screen.
- [ ] Evolution history visible on the result card, clearly labeled where simulated.
- [ ] Daily cycle idempotent (running twice changes nothing).
- [ ] Demo post public, pinned, and playable by a non-moderator account on mobile.
- [ ] No em dashes anywhere (UI, docs, comments). Quick check: `grep -rnP "\x{2014}" src docs`.
- [ ] `npx devvit publish` was never run.
- [ ] Devpost submission sent with app listing link and demo post link.


---

## Post-hackathon gameplay redesign

The original M0-M9 checklist describes the initial daily-game implementation. It is historical context, not the current product direction. Clutch is now being developed as a repeatable competitive evolutionary deception game.

### Product constraints

- Completing three introductory investigations must not lock a player out of The Nest.
- A generation is the shared world/evolution cadence, not a one-session-per-player limit.
- Players need a repeatable path through investigation and forging, with enough available eggs to keep the game playable even when human activity is low.
- Every new judgment must be recorded once, and players must not inspect their own eggs or see the same forgery repeatedly within the same generation.
- Multiple forgeries from one player must have clear ownership, individual inspection records, and sensible player-level ranking aggregation.
- Human competition and character rivals must remain distinguishable in data and presentation without labeling familiar rivals as computer players in the normal game UI.
- The Nest is the primary game home. Your Egg, Hall, and Evolution support play rather than replace it.

### Redesign implementation sequence

| Phase | Scope | Acceptance outcome |
|---|---|---|
| G0 | Repeatable session and data-model design | Documented Redis keys, session cadence, forgery ownership, ranking aggregation, anti-repeat rules, and migration compatibility before changing routes. |
| G1 | Repeatable investigation and forging | Implemented on this branch: three investigations per brood, one new egg per brood, unique multi-egg storage, no-repeat pool replenishment, and player-level Hall aggregation. CI and Reddit playtesting are still pending. |
| G2 | Nest as game home | The Nest always offers a meaningful next action. No completed-day dead end or forced landing on a statistics page. |
| G3 | Investigation and reveal quality | Egg selection, reveal, character reaction, and tell feedback form one satisfying interaction. |
| G4 | Rivals and rematches | Implemented: six named rivals each seed four eggs, rival stats aggregate by character, personal encounters are recorded, fresh eggs from familiar rivals are prioritised for rematches, and the UI shows grounded rivalry records. CI passed; Reddit playtest pending. |
| G5 | First rotating challenge/event | Implemented: Rival Spotlight rotates the named rival each generation, selects one of their unseen eggs as the fake, reveals only the rival identity, and records a successful catch. One attempt per player per generation. Typecheck, lint, tests, and build passed. |
| G6 | Living evolution | Current and previous genuine clutches are shown side by side, with the strongest actual trait changes explained. Future nests continue to use the evolved host signature. Typecheck, lint, tests, and build passed. |
| G7 | Skill mastery | Detective and Forger tracks now use lifetime judgments, catches, inspections, and fooled counts to award titles with clear next milestones. Typecheck, lint, tests, and build passed. |
| G8 | Visual identity and polish | Six custom SVG rival portraits are now integrated into personal rivalries, the rival board, spotlight challenge, and verdict reveals. CI pending; complete final responsive/accessibility review and Reddit playtest. |

### G1 implementation checkpoint

The current branch adds brood counters while preserving generation-wide `judged` and `caught` totals. Each successful forge advances the player into the next brood, creates a unique egg record, and leaves previous eggs and stats intact. The unseen pool is replenished with 12 fresh wild-cuckoo eggs when needed. The human Hall aggregates multiple eggs by author. Existing users are lazily migrated from the original one-brood state.

The client returns to The Nest after forging, clears the previous reveal, and presents the next brood immediately. Your Egg shows the latest forgery and a bounded history of previous eggs.

### Definition of done for the repeatable loop

- [ ] A player who has completed the introductory three investigations can immediately start another meaningful investigation.
- [ ] Forging opportunities recur through a clear, understandable cadence.
- [ ] Players can create more than one forgery per generation without overwriting their previous eggs or stats.
- [ ] A player never judges their own forgery.
- [ ] A player does not encounter the same forgery twice in the same generation unless an explicitly designed rematch/event permits it.
- [ ] Human Hall rankings aggregate players fairly rather than accidentally ranking multiple eggs from the same player as separate people.
- [ ] Rival standings remain separate from human rankings.
- [ ] The Nest never becomes a read-only completion screen.
- [ ] Daily generation closure and evolution continue to work independently of a player's session count.
- [ ] Typecheck, lint, unit tests, build, and a Reddit playtest pass before the phase is marked complete.

Do not implement event modes, rival rematches, mastery rewards, or elaborate animations ahead of G1. First make the base loop repeatable and reliable.
