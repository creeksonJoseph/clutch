import { mulberry32, hashString } from './rng';
import { TRAITS, clamp, extractTraits, type TraitId } from './traits';
import { buildEgg, type Egg, type EggParams } from './genome';

export type TraitParams = { mean: number; spread: number };
export type TraitRef = { mean: number; sd: number };

export type Signature = {
  gen: number;
  traits: Record<TraitId, TraitParams>;
  ref: Record<TraitId, TraitRef>;
  note: string;
  tells: TraitId[];
  mutated: TraitId | null;
};

export function startSignature(): Signature {
  const traits: Record<TraitId, TraitParams> = {} as Record<TraitId, TraitParams>;
  for (const def of TRAITS) {
    traits[def.id] = { mean: def.startMean, spread: def.startSpread };
  }
  const ref = computeRef(traits, 0);
  return {
    gen: 0,
    traits,
    ref,
    note: 'The first clutch. Nobody has tried to fool these hosts yet.',
    tells: [],
    mutated: null,
  };
}

export function sampleParams(sig: Signature, rng: () => number): EggParams {
  const result: Partial<EggParams> = {};
  for (const def of TRAITS) {
    const p = sig.traits[def.id]!;
    let value = p.mean + gaussian(rng) * p.spread;
    value = clamp(value, def.min, def.max);
    result[def.id] = value;
  }
  return result as EggParams;
}

function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function hostEgg(sig: Signature, seed: number): Egg {
  const rng = mulberry32(seed);
  const p = sampleParams(sig, rng);
  return buildEgg(p, Math.floor(rng() * 4294967296));
}

export function hostClutch(sig: Signature): Egg[] {
  return [0, 1, 2, 3].map((i) => hostEgg(sig, hashString(`clutch:${sig.gen}:${i}`)));
}

export function computeRef(traits: Record<TraitId, TraitParams>, gen: number): Record<TraitId, TraitRef> {
  const ref: Record<TraitId, TraitRef> = {} as Record<TraitId, TraitRef>;
  const sig: Signature = {
    gen,
    traits,
    ref: {} as Record<TraitId, TraitRef>,
    note: '',
    tells: [],
    mutated: null,
  };
  const samples: Record<TraitId, number[]> = {} as Record<TraitId, number[]>;
  for (const def of TRAITS) {
    samples[def.id] = [];
  }
  for (let i = 0; i < 200; i++) {
    const egg = hostEgg(sig, hashString(`ref:${gen}:${i}`));
    const measured = extractTraits(egg);
    for (const def of TRAITS) {
      samples[def.id].push(measured[def.id]);
    }
  }
  for (const def of TRAITS) {
    const values = samples[def.id];
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
    ref[def.id] = { mean, sd };
  }
  return ref;
}