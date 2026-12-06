# 03 - Egg genome, traits, signature

This is the heart of the game. Everything here lives in `src/shared/` as pure functions with tests. Implement it first (milestone M1).

## 3.1 The Egg

An egg is a small JSON object. All eggs (host, bot, human) use the same shape.

```ts
export type Stroke = [number, number][];      // points in egg box coords, each 0..1

export type Egg = {
  baseHue: number;        // 0..360 integer
  baseSat: number;        // 0..100 integer
  baseLight: number;      // 0..100 integer
  speckleDensity: number; // 0..60 integer, number of speckles
  speckleSize: number;    // 1..10, one decimal allowed
  speckleDark: number;    // 0..100 integer, how dark speckles are
  speckleSeed: number;    // uint32, decides speckle and ring positions
  ringStrength: number;   // 0..100 integer, blotch ring near the wide end
  scrawls: Stroke[];      // 0..4 strokes, each 2..16 points
};
```

The egg outline is identical for every egg (so the shape never gives the fake away). Use this SVG path in a `viewBox="0 0 200 260"`:

```
M100 10 C150 10 190 100 190 160 C190 220 150 250 100 250 C50 250 10 220 10 160 C10 100 50 10 100 10 Z
```

Narrow end at the top, wide end at the bottom. Egg box coords `(x, y)` in 0..1 map to SVG coords `(x * 200, y * 260)`.

## 3.2 Traits

A trait is one measurable property of an egg. There are 10. Detection, evolution, and bots all work on traits.

```ts
export type TraitId =
  | 'baseHue' | 'baseSat' | 'baseLight'
  | 'speckleDensity' | 'speckleSize' | 'speckleDark'
  | 'ringStrength'
  | 'scrawlCount' | 'scrawlLength' | 'scrawlWobble';

export type TraitDef = {
  id: TraitId;
  label: string;          // used in hints, e.g. "speckle size"
  min: number; max: number;           // allowed value range
  startMean: number; startSpread: number;   // generation 0 host signature
  meanMin: number; meanMax: number;         // keep means inside this
  minSpread: number; maxSpread: number;     // keep spreads inside this
  drift: number;          // typical mean change per generation
};
```

Create `TRAITS: TraitDef[]` with exactly these values:

| id | label | min | max | startMean | startSpread | meanMin | meanMax | minSpread | maxSpread | drift |
|---|---|---|---|---|---|---|---|---|---|---|
| baseHue | base color | 0 | 360 | 38 | 12 | 30 | 330 | 3 | 24 | 10 |
| baseSat | color richness | 0 | 100 | 45 | 10 | 15 | 85 | 2 | 18 | 4 |
| baseLight | brightness | 0 | 100 | 70 | 8 | 40 | 88 | 2 | 14 | 3 |
| speckleDensity | speckle count | 0 | 60 | 26 | 8 | 8 | 48 | 2 | 14 | 3 |
| speckleSize | speckle size | 1 | 10 | 3.5 | 1.0 | 1.5 | 7 | 0.3 | 2.0 | 0.4 |
| speckleDark | speckle darkness | 0 | 100 | 55 | 12 | 20 | 85 | 3 | 20 | 4 |
| ringStrength | ring strength | 0 | 100 | 40 | 15 | 10 | 80 | 3 | 25 | 5 |
| scrawlCount | scrawl count | 0 | 4 | 2 | 0.8 | 1 | 3 | 0.2 | 1.2 | 0.3 |
| scrawlLength | scrawl length | 0.08 | 0.9 | 0.35 | 0.08 | 0.15 | 0.7 | 0.02 | 0.14 | 0.03 |
| scrawlWobble | scrawl wobble | 0 | 1 | 0.5 | 0.15 | 0.15 | 0.85 | 0.03 | 0.25 | 0.05 |

Hue is treated as a plain linear number (means are kept in 30..330 so there is no wrap-around problem).

### Measuring traits from an egg

```ts
export function extractTraits(egg: Egg): Record<TraitId, number>
```

- First 7 traits: copy the field with the same name.
- `scrawlCount`: `egg.scrawls.length`.
- `pathLength(stroke)`: sum of Euclidean distances between consecutive points (in egg box units).
- `scrawlLength`: mean of `pathLength` over strokes, or `0` if none.
- `wobble(stroke)`: `chord = distance(first, last)`; if `chord < 0.001` return 1; else `clamp(pathLength / chord - 1, 0, 1)`.
- `scrawlWobble`: mean of `wobble` over strokes, or `0` if none.

### Surprise score (how odd is a value?)

```ts
export function zScore(id: TraitId, value: number, ref: { mean: number; sd: number }): number {
  const range = TRAIT_BY_ID[id].max - TRAIT_BY_ID[id].min;
  const sd = Math.max(ref.sd, 0.02 * range);   // floor so tiny sd never explodes
  return Math.abs(value - ref.mean) / sd;
}
```

`ref` is the reference in measured-trait space (see 3.4). Always compare measured values against `ref`, never against the raw signature numbers.

## 3.3 Signature

The signature is the rule for generating host eggs on a given day.

```ts
export type TraitParams = { mean: number; spread: number };
export type TraitRef = { mean: number; sd: number };

export type Signature = {
  gen: number;
  traits: Record<TraitId, TraitParams>;   // generation parameters
  ref: Record<TraitId, TraitRef>;         // measured reference, see 3.4
  note: string;                           // one-sentence evolution note shown to players
  tells: TraitId[];                       // traits hosts tightened going into this generation
  mutated: TraitId | null;                // trait that got a mutation
};
```

`startSignature(): Signature` builds generation 0 from the `start*` columns, computes `ref`, `note = "The first clutch. Nobody has tried to fool these hosts yet."`, `tells = []`, `mutated = null`.

### Sampling a host egg

```ts
export function sampleParams(sig: Signature, rng: () => number): Record<TraitId, number> {
  // for each trait: value = clamp(mean + gaussian(rng) * spread, min, max)
}
export function hostEgg(sig: Signature, seed: number): Egg {
  const rng = mulberry32(seed);
  return buildEgg(sampleParams(sig, rng), Math.floor(rng() * 4294967296));
}
export function hostClutch(sig: Signature): Egg[] {
  // 4 eggs, deterministic: seeds hashString(`clutch:${sig.gen}:${i}`) for i in 0..3
}
```

## 3.4 Reference (ref)

Because scrawls are generated from parameters but measured from points, parameters and measured values are not exactly equal. So we measure the truth by sampling.

```ts
export function computeRef(traits: Record<TraitId, TraitParams>, gen: number): Record<TraitId, TraitRef>
```

1. Build a temporary signature from `traits`.
2. Create 200 host eggs with seeds `hashString(\`ref:${gen}:${i}\`)`.
3. `extractTraits` each egg.
4. For each trait compute the mean and the standard deviation (population sd).
5. Return the map.

Call `computeRef` whenever a new signature is created (start or evolve). Store it inside the signature in Redis so it is not recomputed on every request.

## 3.5 Building an egg from parameters

```ts
export function buildEgg(p: Record<TraitId, number>, seed: number): Egg
```

- `rng = mulberry32(seed)`.
- `n = Math.round(clamp(p.scrawlCount, 0, 4))`.
- `scrawls = n strokes`, each from `makeStroke(rng, p.scrawlLength, p.scrawlWobble)`.
- `speckleSeed = Math.floor(rng() * 4294967296)`.
- Round integer fields (`baseHue`, `baseSat`, `baseLight`, `speckleDensity`, `speckleDark`, `ringStrength`), clamp everything to its trait min and max, `speckleSize` rounded to 1 decimal.

```ts
export function makeStroke(rng: () => number, length: number, wobble: number): Stroke {
  const N = 10;
  let x = 0.25 + rng() * 0.5;
  let y = 0.30 + rng() * 0.5;
  let heading = rng() * Math.PI * 2;
  const step = length / (N - 1);
  const pts: Stroke = [[x, y]];
  for (let i = 1; i < N; i++) {
    heading += gaussian(rng) * wobble * 1.2;
    x += Math.cos(heading) * step;
    y += Math.sin(heading) * step;
    x = clamp(x, 0.08, 0.92);
    y = clamp(y, 0.08, 0.92);
    pts.push([round3(x), round3(y)]);
  }
  return pts;
}
```

## 3.6 Validating a player's egg (server side, mandatory)

```ts
export function validateEgg(input: unknown): Egg | null
```

Return `null` (reject) if the input is not an object or any field is missing, not a finite number, or if `scrawls` is not an array. Otherwise return a cleaned egg:

- Each numeric field is clamped to its range from the table and rounded (integers where noted).
- `speckleSeed` must be an integer 0..4294967295; otherwise reject.
- `scrawls`: at most 4 strokes; each stroke 2 to 16 points; each coordinate clamped to 0..1; total points at most 48. More than that: reject.
- Strokes whose total path length is under 0.03 are dropped.

## 3.7 Drawing an egg (client, `EggSvg.tsx`)

Props: `egg: Egg`, `size: number` (px width), `state?: 'idle' | 'picked' | 'fake' | 'ejected'`, `label?: string` (aria-label).

Layers, in this order, all clipped to the egg path with a `clipPath`:

1. Base fill: `hsl(baseHue baseSat% baseLight%)`.
2. Ring: using `rng = mulberry32(speckleSeed ^ 0x9e3779b9)`. Draw `round(ringStrength / 6)` blotches (0 to 17). Each blotch is an ellipse with `rx = 6 + ringStrength * 0.12`, `ry = rx * 0.7`, center `x = 25 + (i + rng() * 0.8) * (150 / count)`, `y = 175 + (rng() - 0.5) * 24` (SVG units, wide end), fill `hsl(baseHue, baseSat%, baseLight * 0.55 %)` at opacity 0.55.
3. Speckles: using `rng = mulberry32(speckleSeed)`. Draw `speckleDensity` circles. Position: rejection-sample `(x, y)` in SVG units until `((x-100)/88)^2 + ((y-140)/108)^2 < 1` (inside the egg), try at most 20 times. Radius `speckleSize * 0.7 * (0.6 + rng() * 0.8)`. Fill `hsl(baseHue, min(100, baseSat + 10)%, baseLight * (1 - 0.75 * speckleDark / 100) %)`.
4. Scrawls: each stroke as a `<path>` with `fill="none"`, `stroke` = same dark color as speckles, `stroke-width = 2.2`, round caps and joins, points mapped `x*200, y*260`, smoothed with simple quadratic midpoints.
5. Shading overlay (same on every egg so it never leaks information): radial gradient, white 0.35 opacity at (35%, 25%) fading to transparent, plus a second radial gradient of black 0.18 opacity at the bottom right rim.
6. Outline: stroke `var(--ink)` width 2, opacity 0.35.

States:
- `picked`: egg scales to 1.06 and gets a 3px `--rust` outline.
- `fake` (after reveal, if it is the forgery): crack animation, see `07-ui-spec.md`.
- `ejected`: translate up and out, rotate, fade.

## 3.8 Seeded random helpers (`rng.ts`)

```ts
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function rng(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number): number {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
```

## 3.9 Tests required for this file (`tests/genome.test.ts`)

1. `mulberry32(5)` produces the same first 5 numbers on every run.
2. `buildEgg(params, seed)` called twice returns deep-equal eggs.
3. `validateEgg` rejects: missing field, NaN, 5 strokes, a 17-point stroke, 49 total points. It accepts a valid egg and clamps `baseHue: 999` to 360.
4. `extractTraits`: a straight 2-point stroke gives wobble 0 and the right length; a stroke that returns to its start gives wobble 1.
5. `computeRef(startSignature().traits, 0)`: for every trait, `ref.mean` is within 15 percent of the trait's range of `startMean` (scrawl traits may be off, so allow 25 percent for those three).
6. `hostClutch` returns 4 eggs and is deterministic.
