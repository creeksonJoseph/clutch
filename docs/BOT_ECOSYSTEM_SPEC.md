# Clutch Bot Ecosystem Specification

## 1. Existing Architecture & Reusable Systems
- **Egg Genome & Traits** (`src/shared/genome.ts`, `src/shared/traits.ts`, `src/shared/signature.ts`): Deterministic `mulberry32` + `hashString` RNG, 10 continuous traits, `hostEgg`, `sampleParams`, `buildEgg`, `extractTraits`, `zScore`.
- **Bot Primitives** (`src/server/core/bots.ts`): `botForgery(sig, skill, seed)`, `botJudge(nest, sig, skill, rng)`, `seedBots(gen, storeForgery)`.
- **Persistence & Evolution** (`src/server/core/forgeries.ts`, `rounds.ts`, `profile.ts`, `generation.ts`): `gen:{gen}:forgeries` zset, `gen:{gen}:humans` hash, `forge:{id}:stats`, `user:{uid}:profile`, `evolve(prev, inputs, newGen)`.
- **Scheduling** (`devvit.json`, `src/server/routes/scheduler.ts`): `daily-cycle` cron (`1 0 * * *`).

## 2. Gaps
1. Seeded bots are anonymous (`authorName: null`) with no persistent identities or performance histories.
2. `botJudge` is only used in `simulate.ts`; human-created eggs receive zero inspections when playing alone.
3. No bot inspection queue, staggered delay, deduplication, or crash recovery exists.
4. `Hall of Forgers` is empty until humans inspect each other 5+ times; no clearly labelled bot rival ranking exists.
5. Client UI does not surface bot personality names on judged rounds or bot inspection verdicts on `ResultCard`.

## 3. Bot Roles & Personalities
Six persistent NPC personalities in `src/shared/bots.ts`:
- **Professor Peck** (`bot-prof-peck`): `judgeSkill: 0.92`, `forgeSkill: 0.72` (highly observant).
- **Cuckoo Zero** (`bot-cuckoo-zero`): `judgeSkill: 0.62`, `forgeSkill: 0.90` (master forger).
- **Mother Hen** (`bot-mother-hen`): `judgeSkill: 0.68`, `forgeSkill: 0.50` (cautious color watcher).
- **Magpie Pip** (`bot-magpie-pip`): `judgeSkill: 0.52`, `forgeSkill: 0.64` (focuses on rings/speckles).
- **Wrenny** (`bot-wrenny`): `judgeSkill: 0.40`, `forgeSkill: 0.28` (hasty fledgling).
- **Blind Beak** (`bot-blind-beak`): `judgeSkill: 0.18`, `forgeSkill: 0.35` (easily fooled).

## 4. Persistence, Scheduling & Recovery
- Persistent bot stats in `bot:{botId}:stats` (`judged`, `caught`, `forged`, `shown`, `fooled`).
- Per-forgery bot deduplication in `forge:{forgeId}:botInspectors` (`hIncrBy(botId, 1) === 1`).
- Per-forgery inspection log in `forge:{forgeId}:botLog` (JSON array of `{ botId, botName, caught, at }`).
- Staggered inspection schedule (`[3s, 15s, 45s, 90s, 180s]`) processed by `processDueBotInspections(gen, now)` from both `GET /api/results` and `/internal/scheduler/bot-inspect` (`*/5 * * * *`), guarded by an atomic `forge:{forgeId}:botlock` key.

## 5. Progression & Fairness Rules
- Cap of `5` bot inspections per human egg (`MAX_BOT_INSPECTIONS_PER_EGG = 5`), preventing unlimited stat farming.
- Bot inspections update `forge:{id}:stats`, `gen:{gen}:forgeries`, and the author's `mineShown`/`mineFooled` (within the 5-inspection cap), but never alter human `judged`, `caught`, `streak`, or `days`.
- `Hall of Forgers` remains strictly human-only (`!record.isBot && shown >= 5`). Bot competitors appear in a separate `Bot Rivals (NPCs)` section.
