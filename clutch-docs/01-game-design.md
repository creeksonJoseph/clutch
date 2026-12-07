# 01 - Game design

## Product vision

Clutch is a competitive evolutionary deception game. Players investigate suspicious eggs, create forgeries to fool other players, compete against recognisable rivals, and influence how an entire species evolves.

The central fantasy is simple: you are part of an evolving bird ecosystem where nobody knows which eggs are genuine and everyone is trying to outsmart everyone else.

Clutch should feel like a game world, not a statistics dashboard. The nest is the player's home. Eggs are physical objects in that world. Investigations are mysteries, verdicts are reveals, forging is creative deception, and evolution changes the world players return to.

## Core design principles

1. **Never close the game after a milestone.** Completing the introductory three investigations or laying an egg must not turn the Nest into a dead end. Players should always have another meaningful activity.
2. **Make deduction the core skill.** Players should learn to recognise genuine host patterns, compare clues, and explain why an egg looks suspicious.
3. **Make forging strategic.** Players study real host eggs and create an imitation intended to fool a changing set of judges.
4. **Make outcomes feel like moments.** A verdict should have anticipation, a clear reveal, a character reaction, and a useful explanation.
5. **Make the ecosystem feel alive.** Generations, rival behaviour, community events, and egg appearances should make the world feel active.
6. **Keep the experience understandable.** Each screen has one short instruction. Do not rely on long tutorials or walls of explanatory text.
7. **Keep competition honest.** Familiar rivals can have character and personality, but the UI must not falsely claim they are real Reddit users.
8. **Avoid feature bloat.** No generic shop, premium currency, or unrelated progression systems.

## The repeatable player loop

1. **Enter the nest.** The Nest is the default home screen. It presents an inviting, readable nest and the next available activity.
2. **Investigate.** The player sees five eggs, studies their appearance, and chooses the suspicious one. The game reveals the answer and explains the strongest tell.
3. **Learn.** Genuine host eggs remain visible as a reference. Players learn the current species signature and patterns that distinguish a forgery.
4. **Forge.** The player creates an egg that belongs in the host nest. The reference clutch stays prominent while they work.
5. **Release and discover.** The egg enters the generation's forgery pool. Human players and familiar rivals inspect it over time. The player can return to see who was fooled and who caught it.
6. **Adapt.** Inspection and forgery outcomes contribute to the ecosystem's evolution. The next generation changes the host signature and asks players to adapt again.
7. **Repeat.** Players can continue investigating and forging after completing the introductory set. Daily milestones may refresh, but they do not lock the player out of the game.

The daily generation is a world/evolution cadence, not a one-session lockout. A generation can have daily challenges and a shared host signature while the player's core activities remain available.

## Home and screen roles

- **The Nest:** the home screen and primary play destination. It should foreground the next playable investigation or challenge, not a dashboard of cards.
- **Forge:** a focused creative activity with genuine host eggs visible as reference.
- **Your Egg:** personal forgery performance, recent verdicts, and what the player can learn. Keep the verdict feed bounded and readable.
- **Hall:** community competition. Human forgers and character rivals are distinct lists, not one misleading ranking.
- **Evolution:** show how the species and host signature are changing. Avoid turning this into another leaderboard.

Navigation supports the game. It should not make the player feel like they are browsing a website.

## Investigation and judging

The nest contains four genuine host eggs and one forgery. Genuine eggs are generated from the current host signature with natural variation. The forgery comes from the generation's available player or rival pool.

The player selects an egg and may spend one close look per nest to compare its strongest trait deviation against the genuine host clutch. The clue gives useful evidence without revealing whether the egg is fake. The player then accuses the selected egg. This turns a blind tap into a small deduction decision without adding a long tutorial or multiple layers of controls.

A reveal should:
- clearly show whether the player caught the forgery,
- identify the forged egg,
- react through the cuckoo or another character,
- explain the most useful giveaway,
- offer a clear next action.

Correct and incorrect answers should both teach. Avoid shaming or guilt-tripping the player.

## Forging

The forge screen must show actual genuine host eggs as a prominent reference, not a tiny decorative strip. The player should understand the target species before changing their egg.

The goal is not to maximise a generic score. It is to make a convincing imitation against the current host signature and the inspection tendencies of the judges likely to encounter it.

A successful forgery should feel like a clever achievement. A caught forgery should expose a useful lesson.

## Familiar rivals

The existing named personalities are a foundation:
- Professor Peck
- Cuckoo Zero
- Mother Hen
- Magpie Pip
- Wrenny
- Blind Beak

Give rivals recognisable tendencies through their actual judging behaviour. For example, a rival may pay closer attention to speckle patterns or be more forgiving of colour variation. Their displayed records and reactions must be based on real recorded game outcomes.

Implemented on this branch:
- each of the six named rivals lays a clutch of four distinct eggs per generation,
- rival standings aggregate inspections across that character's eggs,
- players get personal encounter records showing how often they caught or were fooled by each rival,
- the first nest of a new brood prioritises a fresh egg from a rival the player has actually encountered,
- reveals acknowledge when the player has faced that rival before.

Future direction:
- richer character reactions that acknowledge genuine previous outcomes,
- player-to-player rematches and head-to-head records,
- longer-term rival reputations across generations.

Do not add fake memories, fake social proof, or claims that a character is a human player.

## Engagement and return reasons

Potential systems, to be designed and balanced before implementation:

### Daily challenges and community events

Implemented first event: **Rival Spotlight**. The first eligible nest in each generation features one rotating named rival's fake. The player knows whose fake is hidden but must still find the egg. A successful catch records a Spotlight win. Each player gets one attempt per generation, independent of the repeatable brood loop.

Future event concepts include Perfect Imitation (find an almost flawless forgery), Brood Panic (identify multiple suspicious eggs), Blind Inspection (one clue type is hidden), The Old Nest (investigate a previous generation's eggs), and Cuckoo Invasion (a wave of difficult forgeries).

Events should change the play experience, not merely award a badge for opening the app.

### Rivalries and rematches
Players should be able to recognise opponents they have actually encountered, see a grounded head-to-head record, and encounter their eggs again when the rules allow it.

### Mastery and achievements

The first two skill tracks are implemented using lifetime records from actual judgments and inspections:
- **Detective:** Sharp Eye (10 investigations, 70% caught), Pattern Reader (30, 75%), Nest Guardian (60, 80%).
- **Forger:** Convincing Cuckoo (10 inspections, 60% fooled), Ghost Cuckoo (30, 70%), Perfect Mimic (60, 80%).

The Your Egg page shows the current title, progress to the next title, and the required success rate. There is no XP currency or purchasable progression.

### Living evolution

Community outcomes influence future host signatures. If a particular trait repeatedly fools judges, the species adapts in a visible and strategically meaningful way. The Evolution page now compares genuine host clutches from the current and previous generations, calls out the strongest trait changes, and keeps the catch-rate history. Evolution affects gameplay because the next generation's host eggs are sampled from the evolved signature, not just a chart or decorative artwork.

## Visual and interaction direction

Target a cohesive, illustrated storybook nature aesthetic:
- eggs visibly resting in nests rather than presented like catalogue products,
- expressive bird characters integrated into the world, with six distinctive illustrated rival portraits,
- a compact game dock with custom SVG navigation icons rather than a website-style tab bar,
- custom illustrated portraits for the six familiar rivals in the Hall, challenge, verdict, and personal rivalry views,
- tactile egg selection and a one-use close-look clue,
- satisfying reveal and forge transitions,
- subtle ambient movement that does not compete with the task,
- responsive layouts that preserve the nest and controls on small screens,
- optional, restrained sound effects only if they improve feedback.

The cuckoo mascot is a guide and emotional reaction, not the main attraction. Keep it small and unobtrusive.

## Current implementation versus target

The current branch provides:
- generated genuine host eggs and a generation host signature,
- one forged egg among four genuine eggs in each investigation nest,
- repeatable three-investigation brood cycles and one new forgery per cycle,
- unique multi-egg ownership, individual inspection stats, and a bounded egg history,
- rival-pool replenishment when unseen eggs run out,
- a one-use close-look clue before each verdict,
- six named rivals with four eggs each, player-specific encounter histories, fresh rematches, and rivalry records,
- lifetime Detective and Forger mastery tracks with skill-based titles and next milestones,
- an egg forge using genuine host eggs as reference,
- named rival forgeries and automated rival inspections,
- personal egg results, a human Hall aggregated by player, a separate rival board, and an evolution view,
- a compact custom-icon game dock, illustrated nest scene, animated cuckoo guide, and clearer screen instructions.

Automated CI has passed for repeatable gameplay, the game shell, one-look investigation, and rival rematches. Reddit playtesting is still required.

The current branch implements repeatable three-investigation brood cycles, one forgery per cycle, multiple unique eggs per player, rival-pool replenishment, and player-level Hall aggregation. CI and Reddit playtesting are still required. Event modes, player rematches, mastery achievements, deeper investigation tools, and a more immersive visual world remain target work.

## Out of scope for the current redesign

- Generic currency, shops, paid boosts, or loot boxes.
- Real-time multiplayer that requires players to be online simultaneously.
- Unrelated mini-games that do not reinforce deduction, deception, rivalry, or evolution.
- Fake player identities or fabricated social interactions.
- Large tutorials and dense stat dashboards.

## Hackathon judging map

| Criterion | How Clutch should satisfy it |
|---|---|
| Delightful UX | Clear investigations, tactile eggs, expressive reveals, and a satisfying forge. |
| Polish | Consistent art direction, responsive layouts, useful feedback, and reliable repeatable play. |
| Reddit community feel | Shared evolving species, human competition, comments, and recognisable rival encounters. |
| Daily content | Changing generations, host signatures, challenges, and community events. |
