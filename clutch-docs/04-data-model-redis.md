# 04 - Data model (Redis)

Redis is the only storage. Build every key through functions in `src/server/core/keys.ts`. Never hand-type a key anywhere else.

## Rules

- Allowed structures: strings (JSON or plain), numbers via `incrBy`, hashes, sorted sets. Do NOT use Redis sets or lists (not supported in Devvit Redis).
- There is no key scanning. Every collection needs an index key (a sorted set or hash you maintain).
- JSON values are stored as strings: `JSON.stringify` on write, `JSON.parse` on read, with a try/catch that treats a bad value as missing.
- "Do this once" operations use an atomic counter: `(await redis.incrBy(flagKey, 1)) === 1` means you won the race. Anything else means someone already did it.
- Verify each Redis method name and argument shape in `node_modules/@devvit/redis` types before use. Methods used in this project: `get`, `set`, `incrBy`, `hSet`, `hGet`, `hGetAll`, `hIncrBy`, `zAdd`, `zIncrBy`, `zRange`, `zCard`, `zScore`, `expire`.

## Keys

`{gen}` is the generation number, `{uid}` is the Reddit user id, `{pid}` is the post id.

### Posts and generations

| Key | Type | Value |
|---|---|---|
| `post:{pid}:gen` | string | generation number as text |
| `gen:{gen}:sig` | string | JSON `Signature` (see `03`) |
| `gen:{gen}:summary` | string | JSON `GenSummary` (written when the generation is closed) |
| `gen:{gen}:closed` | string | `"1"` once evolution has consumed this generation |
| `gen:{gen}:seeded` | number | atomic flag, bots seeded once |
| `gen:{gen}:closeflag` | number | atomic flag, so the generation closes once |
| `latest:gen` | string | number of the newest generation that has a signature |

```ts
type GenSummary = {
  gen: number;
  forgeries: number;      // forgeries with at least 1 inspection
  judgments: number;
  catchRate: number;      // 0..1
  note: string;           // the note that was shown during this generation (its own signature note)
  tells: TraitId[];       // traits that tightened for the NEXT generation
  simulated: boolean;     // true for fast-forward generations
};
```

### Forgeries

| Key | Type | Value |
|---|---|---|
| `forge:{id}` | string | JSON `ForgeRecord` |
| `forge:{id}:stats` | hash | fields `shown`, `caught` (numbers) |
| `gen:{gen}:forgeries` | zset | member = forge id, score = `shown` count (so the least inspected come first) |
| `gen:{gen}:humans` | hash | field = forge id, value = `"1"` for human forgeries (lets us exclude bots from the Hall of Forgers) |

```ts
type ForgeRecord = {
  id: string;            // first human egg: "h-{gen}-{uid}"; later eggs add a sequence suffix
  gen: number;
  authorId: string | null;     // stable Reddit id for humans; rival identity for bots
  authorName: string | null;   // human username or a named/wild rival
  isBot: boolean;
  botSkill: number | null;     // 0..1, only for bots
  egg: Egg;
  createdAt: number;           // ms
  lateArchive: boolean;        // true if created after the generation closed
};
```

Players can lay one egg per brood. The first egg retains the legacy `h-{gen}-{uid}` ID where available; later eggs use unique sequence suffixes. Never overwrite an earlier egg or its stats.

### Per-player, per-generation

| Key | Type | Value |
|---|---|---|
| `gen:{gen}:u:{uid}:judged` | number | generation-wide total investigations, with no three-round cap |
| `gen:{gen}:u:{uid}:caught` | number | generation-wide total fakes caught |
| `gen:{gen}:u:{uid}:cycle` | number | current zero-based brood cycle |
| `gen:{gen}:u:{uid}:cycleJudged` | number | investigations completed in the current brood, 0 to 3 |
| `gen:{gen}:u:{uid}:seen` | hash | forgery IDs inspected by this player; retained across broods |
| `gen:{gen}:u:{uid}:cycle:{cycle}:forgeflag` | number | atomic flag allowing one forgery in this brood |
| `gen:{gen}:u:{uid}:forgeCount` | number | number of new eggs laid through the repeatable flow |
| `gen:{gen}:u:{uid}:forgeIds` | hash | all owned egg IDs and their sequence order |
| `gen:{gen}:u:{uid}:forgeId` | string | latest egg ID, retained as the compatibility pointer |
| `gen:{gen}:u:{uid}:spotlight` | string | once-per-generation key set when the player receives the Rival Spotlight challenge |
| `gen:{gen}:u:{uid}:open` | string | roundId of the currently open round (so refresh does not skip a nest) |

### Rounds

| Key | Type | Value |
|---|---|---|
| `round:{roundId}` | string | JSON `{ gen, uid, forgeId, correctIndex, n }` where `n` is nest number 1 to 3 within the current brood |
| `round:{roundId}:answered` | number | atomic flag |

Set an expiry of 3 days on both round keys right after writing them (`expire`).

`roundId` is a random 12 character string (letters and digits) from `Math.random()`. This is the only allowed use of `Math.random()` in server code besides seeds.

### Profiles (lifetime)

| Key | Type | Value |
|---|---|---|
| `user:{uid}:profile` | hash | fields below, all numbers stored as text |

Fields: `streak`, `lastGen` (last generation completed), `days` (completed days), `judged`, `caught`, `forged`, `mineShown` (times others inspected my eggs), `mineFooled` (times my eggs fooled someone).

Lifetime detection rate = `caught / judged`. Lifetime fool rate = `mineFooled / mineShown`. Use 0.5 when the denominator is 0.

### Rival identities and personal encounters

- Each of the six named rival personalities receives four distinct egg records per generation. All four map to the same stable personality ID in `gen:{gen}:bots`.
- `getBotRivals` aggregates inspection stats across all eggs belonging to a personality, so each rival appears once on the separate rival board.
- `gen:{gen}:u:{uid}:rivals` is a hash of rival personality ID to last encounter timestamp.
- `gen:{gen}:u:{uid}:rival:{rivalId}:stats` stores that player's `encounters`, `caught`, and `fooled` counts against the rival.
- `user:{uid}:profile.challengeWins` stores the player's lifetime successful Rival Spotlight challenges.
- The first eligible nest of a generation is a Rival Spotlight challenge, selecting an unseen egg from `BOT_PERSONALITIES[gen % personalityCount]`. The round stores the challenge identity so refreshes preserve it. The client sees the rival name, never the forge ID or correct index.
- The first nest of a new brood prefers an unseen egg from a rival the player has previously encountered. The reveal marks a familiar rival based on the player's actual encounter record.
- Wild-cuckoo eggs added by pool replenishment are not falsely assigned a named personality or included in the six-character board.

### Brood progression and multi-egg ownership

- `judged` and `caught` remain generation-wide totals for compatibility and player history.
- `cycleJudged` gates the three investigations in the current brood. After the third judgment, `/api/round` waits for a forgery.
- `/api/forge` uses the current brood's atomic flag, stores a new unique egg, indexes it in `forgeIds`, updates the latest `forgeId`, and advances `cycle` while resetting `cycleJudged` to zero.
- `getBroodState` lazily migrates old players. A legacy player who already judged three nests and laid their old single egg starts a fresh brood without losing the egg or its inspection stats.
- `getHallOfForgers` aggregates `shown` and `caught` across every egg by author ID before applying the five-inspection threshold. Each human appears once.
- `gen:{gen}:wildPoolCount` allocates unique IDs for extra wild-cuckoo eggs when the unseen pool runs dry.

## Reading and writing patterns

### Creating or loading a generation (`generation.ts`)

```ts
export async function getOrCreateSignature(gen: number): Promise<Signature>
```
1. `get gen:{gen}:sig`. If present, parse and return.
2. If `gen <= 0`: build `startSignature()`, `set`, set `latest:gen`, return.
3. Otherwise: ensure generation `gen-1` exists (recursive call), then `closeGeneration(gen - 1)` (see `06`) which evolves and writes `gen:{gen}:sig`. Return it.

This lazy path means the game works even if the scheduler never fired.

### Storing a forgery (`forgeries.ts`)

```ts
export async function storeForgery(rec: ForgeRecord): Promise<void>
```
1. `set forge:{id}` JSON.
2. `hSet forge:{id}:stats { shown: "0", caught: "0" }`.
3. `zAdd gen:{gen}:forgeries { member: id, score: 0 }`.
4. If human: `hSet gen:{gen}:humans { [id]: "1" }`.

### Picking a forgery for a judge (`forgeries.ts`)

```ts
export async function pickForgery(gen: number, uid: string, nestNo: number): Promise<ForgeRecord | null>
```
1. Read the generation forgery index and the player's `seen` hash.
2. Exclude every previously seen ID and every record whose `authorId` matches the current player. This covers all of the player's eggs, not just the first legacy ID.
3. If `nestNo === 1`, prefer the lowest-skill rival forgery for a gentler first nest. Later nests choose from the remaining unseen pool.
4. If no unseen candidates remain, `replenishBotPool` creates 12 fresh wild-cuckoo eggs with unique IDs and adds them to the generation pool. The route retries selection, so a solo player never runs out of nests.

### Recording a judgment (`rounds.ts`)

On answer, in this order:
1. `incrBy round:{rid}:answered 1` must be `1`, else return 409.
2. `hIncrBy forge:{fid}:stats shown 1`; if caught `hIncrBy ... caught 1`.
3. `zIncrBy gen:{gen}:forgeries 1 fid`.
4. `hSet gen:{gen}:u:{uid}:seen { [fid]: "1" }`.
5. `incrBy gen:{gen}:u:{uid}:judged 1` and `incrBy gen:{gen}:u:{uid}:cycleJudged 1`; if caught `incrBy ...:caught 1`.
6. Player profile: `hIncrBy user:{uid}:profile judged 1` (+ `caught` if caught).
7. If the forgery has a human author: `hIncrBy user:{author}:profile mineShown 1` (+ `mineFooled` if the judge was fooled).
8. Delete the open-round pointer: `set gen:{gen}:u:{uid}:open ""`.

### Streak update (`profile.ts`) when a player lays their egg

```ts
export async function completeDay(uid: string, gen: number, archive: boolean): Promise<{ streak: number }>
```
- Read `lastGen` and `streak`.
- If `archive` is true: change nothing, return the current streak.
- If `lastGen === gen`: no change.
- If `lastGen === gen - 1`: `streak += 1`.
- Else `streak = 1`.
- Set `lastGen = gen`, `days += 1` (only when `lastGen !== gen` before the update), `forged += 1`.

## Size limits (sanity)

An egg JSON is about 400 to 900 bytes. 500 forgeries per generation is under 0.5 MB. No cleanup job is needed for a hackathon.
