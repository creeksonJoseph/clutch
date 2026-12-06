# 06 - Daily cycle, evolution, bots, fast-forward

Files: `evolution.ts`, `bots.ts`, `simulate.ts`, `generation.ts`, `scheduler.ts`. Pure math lives in `evolution.ts` and `bots.ts` so it can be unit tested without Redis. Redis reading and writing lives in `generation.ts` and `simulate.ts`.

## 6.1 The daily cycle

Runs from `/internal/scheduler/daily-cycle` at 00:01 UTC. Also callable from code as `runDailyCycle(gen)`.

```ts
export async function runDailyCycle(gen: number): Promise<{ postId: string }> {
  await getOrCreateSignature(gen);   // closes gen-1 and evolves if needed
  await seedBots(gen);               // once, guarded by gen:{gen}:seeded
  const post = await createPost(gen);
  return { postId: post.id };
}
```

`closeGeneration(prev)` (called inside `getOrCreateSignature(gen)` when `gen:{gen}:sig` is missing):

1. Win the race: `incrBy gen:{prev}:closeflag 1 === 1`. If you lose, poll `gen:{gen}:sig` up to 5 times with a 300 ms wait, then return it.
2. Load the previous signature.
3. Load all forgeries of `prev`: `zRange gen:{prev}:forgeries 0 499` (the 500 most inspected is fine: use reverse order or take the last 500; if the zset has fewer than 500 just take all). For each id read `forge:{id}` and `forge:{id}:stats`.
4. Build `EvolutionInput[]` and call `evolve(prevSig, inputs, gen)`.
5. Write `gen:{gen}:sig`, `latest:gen`, `gen:{prev}:summary`, and `gen:{prev}:closed = "1"`.

Forgeries with `lateArchive === true` are excluded from `inputs`.

## 6.2 The evolution algorithm (`evolution.ts`)

```ts
export type EvolutionInput = { egg: Egg; shown: number; caught: number };

export function evolve(prev: Signature, inputs: EvolutionInput[], newGen: number): {
  signature: Signature;
  summary: { forgeries: number; judgments: number; catchRate: number; tells: TraitId[] };
}
```

Use `rng = mulberry32(hashString('evolve:' + newGen))` for all randomness. No `Math.random()`.

### Step 1: eligible forgeries

`eligible = inputs.filter(i => i.shown >= 3)`. `judgments = sum of shown over all inputs`, `catchRate = sum caught / judgments` (0.5 if no judgments). `forgeries = count of inputs with shown >= 1`.

### Step 2: tell score per trait

If `eligible.length < 8`: every tell score is 0 and the note says the hosts had too little evidence.

Otherwise, for each trait `t`:
- `x_i = zScore(t, extractTraits(egg_i)[t], prev.ref[t])` for each eligible forgery,
- `y_i = caught_i / shown_i`,
- `tell_t = max(0, pearson(x, y))`. If either array has zero variance, `tell_t = 0`.

`pearson` is the standard correlation coefficient. Put it in `evolution.ts` and test it.

Meaning: a trait is a "tell" when forgeries that were far off on that trait were caught more often.

### Step 3: pick the tells

`tells` = the top 2 traits by `tell_t`, only those with `tell_t >= 0.15`. (Can be 0 to 2 traits.)

### Step 4: new spreads

For each trait with params `{mean, spread}` and definition `def`:
- If `t` is in `tells`: `spread' = spread * (1 - 0.35 * tell_t)`. Hosts become more consistent on this trait, so deviations stand out more.
- Else: `spread' = spread + 0.12 * (def.startSpread - spread)`. Spreads slowly relax to their starting values.
- Clamp `spread'` to `[def.minSpread, def.maxSpread]`.

### Step 5: drift and one mutation

For each trait: `mean' = mean + gaussian(rng) * 0.5 * def.drift`, clamped to `[def.meanMin, def.meanMax]`.

Mutation: choose one trait not in `tells` using `rng` (index `floor(rng() * candidates.length)`). Add `(rng() < 0.5 ? -1 : 1) * 2.5 * def.drift` to its mean (clamped). Record it as `mutated`.

### Step 6: note text

`copy.evolutionNote({ tells, mutated, catchRate, hadEnoughData, direction })` builds one sentence from templates (see below). Never include numbers other than a rounded percentage.

Templates (pick by cases):
- Not enough data: `Too few eggs were inspected, so the hosts only drifted a little.`
- Tells present: `Hosts tightened their ${A}${tells.length === 2 ? ' and ' + B : ''} after ${pct}% of forgeries were caught.`
- No tells but data: `Forgers kept pace this time, so the hosts stayed loose and drifted.`
- Mutation appended when present: ` A mutation shifted ${mutatedLabelWithDirection}.` where direction text is `higher` or `lower`, for example `A mutation shifted speckle size higher.`

### Step 7: build the new signature

```ts
const traits = ...;                       // new means and spreads
const ref = computeRef(traits, newGen);
return { gen: newGen, traits, ref, note, tells, mutated };
```

## 6.3 Bots (`bots.ts`)

### Bot forger

```ts
export function botForgery(sig: Signature, skill: number, seed: number): Egg
```
- `rng = mulberry32(seed)`.
- `p = sampleParams(sig, rng)` (start from a normal host egg).
- For each trait: `err = gaussian(rng) * (0.3 + 2.2 * (1 - skill)) * sig.traits[t].spread`; `p[t] = clamp(p[t] + err, min, max)`.
- Blind spot: choose one random trait and add `+/- 2 * sig.traits[t].spread` more (random sign).
- `return buildEgg(p, Math.floor(rng() * 4294967296))`.

So skill 1 is almost indistinguishable and skill 0 is clumsy.

### Seeding (`seedBots(gen)`)

1. If `incrBy gen:{gen}:seeded 1 !== 1`, return.
2. `prevSummary = gen:{gen-1}:summary` (if any). `skillMean = clamp(0.5 + (prevCatchRate - 0.5), 0.25, 0.85)` where `prevCatchRate` defaults to 0.5. High catch rate means forgers were too weak, so bots get better.
3. For `i` in 0..23: `skill = clamp(skillMean + (i / 23 - 0.5) * 0.6, 0.05, 0.95)`; seed `hashString('bot:' + gen + ':' + i)`.
4. Store each as `ForgeRecord` with `id = b-{gen}-{i}`, `isBot: true`, `botSkill: skill`, `authorName: null`.

### Bot judge (used only by simulation)

```ts
export function botJudge(nest: Egg[], sig: Signature, skill: number, rng: () => number): number
```
- Choose 3 distinct random traits; give each a weight `0.5 + rng()`.
- For each egg: `oddness = sum over the 3 traits of weight * zScore(trait, value, sig.ref[trait])`, then add `gaussian(rng) * (0.2 + 1.5 * (1 - skill))`.
- Return the index with the highest `oddness`.

Because judges look at only 3 random traits each, the crowd's catch pattern across forgeries reveals which traits matter, which is what `evolve` measures.

## 6.4 Fast-forward simulation (`simulate.ts`)

Purpose: give the evolution strip real history before judges arrive. Moderator menu item "run a simulated season".

```ts
export async function simulateSeason(count: number): Promise<void>
```

For `g` from `start` to `start + count - 1` where `start = currentGen` (the generation of today), but writing into generations **before** today is not allowed because their keys may already exist. So simulate in an isolated way:

1. Let `base = currentGen`. Simulated generations are numbered `base - count` to `base - 1` (the past). If any of them already has `gen:{g}:sig`, skip simulation entirely and toast `A season already exists`.
2. For `g = base - count` to `base - 1`:
   - `sig = g === base - count ? startSignature-with-gen-g : evolved signature from the previous simulated generation`. (Implement by building `startSignature()` and overriding its `gen` and recomputing `ref` for `g`; then `set gen:{g}:sig`.)
   - `seedBots(g)`.
   - Simulate human-like forgers: create 12 more bot forgeries with ids `s-{g}-{n}` and skills spread 0.2 to 0.9, stored with `isBot: true`.
   - Simulate judges: 150 judgments. For each: pick a forgery at random among the 36, build a 5-egg nest like a real round (4 host eggs from `hostEgg(sig, hashString('sim:'+g+':'+j+':'+i))`), call `botJudge` with a judge skill uniform in 0.2..0.9, and record stats directly with `hIncrBy forge:{id}:stats shown/caught` and `zIncrBy gen:{g}:forgeries`.
   - Close it: run the same `closeGeneration` logic but flag `simulated: true` in the summary. The evolution writes `gen:{g+1}:sig`. For the last simulated generation (`base - 1`), this writes `gen:{base}:sig`, which becomes today's real signature. 
3. Set `latest:gen = base`.

Result: today's generation starts from an evolved signature with 5 generations of history. The history strip shows them with a small "simulated" label (`HistoryItem.simulated`).

Honesty rule: the UI labels these generations `bot season` in the evolution strip. Do not present simulated history as human history.

## 6.5 Tests (`tests/evolution.test.ts`, `tests/bots.test.ts`)

1. `pearson([1,2,3],[2,4,6]) === 1` (within 1e-9); zero variance returns 0.
2. With synthetic inputs where catch rate rises with `speckleSize` deviation and nothing else, `evolve` returns `speckleSize` in `tells` and its spread shrinks.
3. With fewer than 8 eligible forgeries, `tells` is empty and spreads relax toward start values.
4. After 30 chained `evolve` calls with random inputs: no NaN, every mean and spread inside its bounds.
5. `evolve` is deterministic for the same inputs and `newGen`.
6. `botForgery` with skill 0.9 is on average closer to the signature than skill 0.1 (average summed z over 200 samples).
7. `botJudge` accuracy rises with judge skill: over 300 simulated nests, skill 0.9 catches more than skill 0.2.
8. Simulated catch rate over 5 generations stays between 0.25 and 0.85. If it does not, adjust the numbers in 6.3 until it does, and record the change in `docs/DECISIONS.md`.
