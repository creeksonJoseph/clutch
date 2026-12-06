# 01 - Game design

## The idea in plain words

In nature, some cuckoos lay a forged egg in another bird's nest. If the host does not notice, she raises the cuckoo's chick. Hosts fight back by evolving egg patterns that are hard to copy. Cuckoos then get better at copying. Clutch turns that arms race into a daily game where real players play both sides.

Each day is one "generation". Every generation has:

- a **host signature**: the pattern the host birds' eggs follow that day (colors, speckles, a ring of blotches, and hand-drawn-looking scrawl lines),
- a **pool of forged eggs** made by players and by bots,
- a **result**: which forgeries got caught, and which traits gave them away.

At the end of the day the game studies which traits gave forgeries away and evolves tomorrow's host signature. The community watches the species evolve.

## Player journey (target: about 90 seconds)

1. **Feed preview (splash).** A small animated nest with the host clutch. Text: generation number and one line. A single button: Play (or "See how your egg is doing" if the player already finished today).
2. **Judge 3 nests.** Each nest shows 5 eggs. One is a forgery. The player taps the one they think is fake. Instant reveal: the fake cracks open (caught) or the player's tapped real egg is thrown out of the nest (fooled). A one-line "tell" hint explains the biggest giveaway. Then the next nest.
3. **Forge an egg.** Unlocks after 3 nests. The player sees the host clutch at the top and builds a forgery with sliders and a pen for scrawl lines. Button: Lay egg.
4. **Result card (the only end screen).** Shows: the player's egg, how many hosts it has fooled so far (or "waiting for hosts"), nests caught out of 3, streak, title, and the generation's evolution note. Buttons: Discuss in comments, and Join the subreddit.
5. **Return visits.** Opening the post again goes straight to the result card with updated numbers, because other players keep judging the player's egg all day. This is the re-engagement loop.

## Rules

- One session per player per generation: exactly 3 judged nests and exactly 1 forged egg.
- A player never judges their own egg and never sees the same forgery twice in one generation.
- The forge step is locked until the 3 nests are judged. This teaches what gives forgeries away before the player tries to hide it.
- Posts are never "closed". Any past generation post stays fully playable in **archive mode**: judging and forging still work, but eggs made after the generation closed do not influence evolution, and the streak is not updated. A small tag says "Archive". This keeps the demo post playable for judges after the deadline.
- Players cannot see which egg is fake before answering. The server holds the answer.

## Scoring and progress

- **Detection:** caught nests out of 3 for this generation.
- **Fool rate:** `fooled / shown` for the player's egg, where `shown` is how many judges have inspected it. Show the number only when `shown >= 3`; before that show "waiting for hosts".
- **Streak:** number of consecutive generations (days) the player finished a full session. Resets to 1 after a missed day. Not updated in archive mode.
- **Title (flair tier):** computed from lifetime stats.
  - Under 3 completed days: `Hatchling`
  - Otherwise let `rating = (lifetimeDetectionRate + lifetimeFoolRate) / 2` (use 0.5 for a rate with no data yet):
    - rating below 0.45: `Nestling`
    - 0.45 to below 0.60: `Drongo`
    - 0.60 to below 0.75: `Cuckoo Finch`
    - 0.75 or more: `Master Mimic`
  - Show the title on the result card. Stretch goal: also set Reddit user flair (see `05-api-spec.md`, section "Flair").
- **Hall of Forgers (stretch):** top 5 forgeries of the generation by fool rate with at least 5 inspections.

## Bots (honest by design)

Judges will play alone, so a real crowd cannot be assumed. Each generation is seeded with 24 computer-made forgeries ("wild cuckoos") of mixed skill. The UI never claims a bot egg was made by a person: bot authors display as `a wild cuckoo`. The how-it-works line on the result card says: "Some forgeries are made by wild cuckoos (computer players) so there is always a nest to inspect." Bot eggs never appear in leaderboards, streaks, or titles.

## Content calibration (difficulty stays fair)

The target catch rate is about 50 percent (judges catch half of forgeries). Each day the bot skill average is adjusted toward that target (see `06-daily-cycle-evolution-bots.md`). The first nest a new player sees is always an easy one: pick the forgery from the pool whose bot skill is lowest. After that nests are random from the least-inspected forgeries.

## Reddit-native features used

- **Comments:** the result card has a "Discuss your tells" button that opens the post's comment thread. The scheduler also posts a stickied comment on each daily post with the prompt: "What gave the fakes away today?"
- **Flair/titles:** Hatchling to Master Mimic.
- **Streaks:** per-user streak.
- **Subscribe prompt:** a "Join r/<subreddit>" button on the result card (once).
- **Daily post:** new post every day at 00:01 UTC.
- The game is not about Reddit itself. It is about community behavior (an evolving shared species), which is the Reddit-y part.

## Out of scope (do not build)

Accounts or login screens, multiplayer real-time play, sound packs, shop or currency, 3D, image uploads, chat, anything needing third-party APIs.

## Hackathon judging map

| Criterion | Where it is satisfied |
|---|---|
| Delightful UX | Instant reveal animations, 10 second learning curve, no text walls. |
| Polish | Archive mode, empty/loading/error states, viewport-fit layout, accessibility rules in `07-ui-spec.md`. |
| Reddit-y | Shared species evolving from community behavior, comments thread, flair titles, streaks. |
| Daily content | New generation each day, new host signature, new forgery pool, visible evolution history. |
