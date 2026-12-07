# Clutch

## Inspiration

Clutch was inspired by one of nature's most fascinating survival strategies: brood parasitism.

Cuckoo birds lay their eggs in other birds' nests, leaving unsuspecting hosts to raise their young. The hosts, in turn, have evolved ways to recognise and reject foreign eggs. This creates a fascinating evolutionary arms race where deception and detection constantly compete.

We wanted to turn this natural phenomenon into a competitive game where players experience both sides of this battle. What if you could be the host trying to expose an impostor one moment, then become the cuckoo trying to fool everyone the next?

That idea became Clutch.

## What it does

Clutch is a competitive evolutionary deception game built around two interconnected roles: hosts and cuckoos.

As a host, you investigate eggs in your nest, examine evidence, identify suspicious ones, and decide which eggs belong and which are impostors.

As a cuckoo, you forge convincing eggs and attempt to deceive hosts into accepting them.

The game revolves around investigation, forgery, judgement, and adaptation. Players build a track record of successes and failures, earn recognition, and progress through an evolving ecosystem.

The interesting part is that neither side has a permanent advantage. Better detection creates pressure for better deception, and better deception forces hosts to become more observant.

## How we built it

Clutch is built as a Reddit-native game using the Devvit Web platform.

Our technology stack includes:

- **React:** Building the interactive game interface and gameplay experience.
- **Vite:** Frontend development and bundling.
- **Hono:** Handling server-side routes and game logic.
- **Redis:** Persisting game state, player progression, and shared game data.
- **Devvit:** Integrating the game into Reddit's ecosystem.

We structured the project around individual gameplay systems, including egg forging, investigation, judgement, player progression, and generation management.

We also implemented bot-driven gameplay, evolution calculations, generation-closing logic, and scheduled game processes.

The aim was to make the different systems work together as one continuous game rather than a collection of disconnected features.

## Challenges we ran into

One of our biggest challenges was making two opposing gameplay roles feel equally interesting.

It is easy to make a game where players simply identify fake eggs, but much harder to make forging just as engaging as investigating. Both sides need meaningful decisions, opportunities to outsmart opponents, and consequences for their actions.

Another challenge was coordinating the different game systems. Investigation results, player statistics, progression, generation changes, and scheduled processes all need to remain consistent.

We also had to rethink parts of the player experience. Completing an investigation should feel like meaningful progress, not leave players confused about where to go next. Making the Hall of Forgers, player statistics, and progression communicate their purpose clearly required careful iteration.

## Accomplishments that we're proud of

- Building a game around a real evolutionary phenomenon and turning it into an interactive competitive experience.
- Implementing both the host investigation and cuckoo forging gameplay systems.
- Building bot-driven gameplay and evolutionary calculations.
- Creating generation management and progression systems.
- Developing Clutch as a Reddit-native experience rather than requiring players to leave Reddit to play.
- Establishing a modular foundation that allows us to expand gameplay without rebuilding everything from scratch.

Most importantly, we're proud that Clutch is growing beyond its original idea into a game with interconnected mechanics and room for long-term player progression.

## What we learned

We learned that an interesting concept is only the beginning of building a good game.

The actual challenge is making every action meaningful. Catching an impostor should feel rewarding. Successfully deceiving someone should feel clever. Losing should teach players something they can use in their next round.

We also learned how interconnected game mechanics are. A seemingly small change to progression or investigation can affect navigation, statistics, and the overall gameplay experience.

Building with Devvit also pushed us to think differently about developing games within an existing social platform, particularly around persistence, server-side logic, and shared game state.

## What's next for Clutch

We want to turn Clutch into an evolving competitive ecosystem that players genuinely want to return to.

Some of our planned improvements include:

- **Smarter rivals:** Develop NPC personalities that learn from player behaviour and become more challenging over time.
- **Deeper evolution:** Make successive generations feel meaningfully different, with changing traits and adaptations.
- **Player reputation:** Build recognisable identities around players' history of deception, investigation, victories, and failures.
- **Competitive gameplay:** Introduce stronger rivalries, leaderboards, and reasons to compete beyond individual rounds.
- **More meaningful progression:** Give players new challenges, achievements, and milestones worth pursuing.
- **Better social experiences:** Make interactions between players more memorable and create stories worth sharing.

Our ultimate vision is to create a game where no strategy remains unbeatable forever.

In Clutch, the better everyone gets at detecting deception, the better everyone else must become at deception itself. The game evolves because its players do.
