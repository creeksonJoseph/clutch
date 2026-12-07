import { mulberry32, hashString, gaussian } from './rng';
import { TRAITS, TRAIT_BY_ID, extractTraits, zScore, type TraitId } from './traits';
import type { Signature } from './signature';
import type { EvolutionChange } from './types';
import { computeRef } from './signature';
import { evolutionNote } from './copy';

export type EvolutionInput = { egg: unknown; shown: number; caught: number };
export function compareSignatures(previous: Signature, current: Signature): EvolutionChange[] {
  const changes = TRAITS.map((def) => {
    const before = previous.traits[def.id]!;
    const after = current.traits[def.id]!;
    let meanDelta = after.mean - before.mean;
    if (def.id === 'baseHue') meanDelta = ((meanDelta + 540) % 360) - 180;
    const spreadDelta = after.spread - before.spread;
    const range = def.max - def.min;
    const meanStrength = Math.abs(meanDelta) / range;
    const spreadStrength = Math.abs(spreadDelta) / range;
    const strength = Math.max(meanStrength, spreadStrength);
    if (strength < 0.005) return null;

    let description: string;
    if (spreadStrength >= meanStrength && spreadStrength >= 0.005) {
      description = spreadDelta < 0
        ? `${def.label[0]!.toUpperCase()}${def.label.slice(1)} is becoming more consistent.`
        : `More variation is appearing in ${def.label}.`;
    } else if (def.id === 'baseHue') {
      description = `The average base colour shifted by ${Math.round(Math.abs(meanDelta))}°.`;
    } else {
      description = `${def.label[0]!.toUpperCase()}${def.label.slice(1)} ${meanDelta > 0 ? 'increased' : 'decreased'}.`;
    }

    return { id: def.id, label: def.label, description, strength };
  });

  return changes
    .filter((change): change is EvolutionChange => change !== null)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 3);
}


export function pearson(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i]! - meanX;
    const dy = y[i]! - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }
  if (varX === 0 || varY === 0) return 0;
  return cov / Math.sqrt(varX * varY);
}

export function evolve(
  prev: Signature,
  inputs: EvolutionInput[],
  newGen: number
): {
  signature: Signature;
  summary: { forgeries: number; judgments: number; catchRate: number; tells: TraitId[] };
} {
  const rng = mulberry32(hashString('evolve:' + newGen));

  const eligible = inputs.filter((i) => i.shown >= 3);
  const judgments = inputs.reduce((sum, i) => sum + i.shown, 0);
  const totalCaught = inputs.reduce((sum, i) => sum + i.caught, 0);
  const catchRate = judgments > 0 ? totalCaught / judgments : 0.5;
  const forgeries = inputs.filter((i) => i.shown >= 1).length;

  const tells: TraitId[] = [];
  const tellScores: Record<TraitId, number> = {} as Record<TraitId, number>;

  if (eligible.length >= 8) {
    for (const def of TRAITS) {
      const x: number[] = [];
      const y: number[] = [];
      for (const input of eligible) {
        const traits = extractTraits(input.egg as { baseHue: number; baseSat: number; baseLight: number; speckleDensity: number; speckleSize: number; speckleDark: number; speckleSeed: number; ringStrength: number; scrawls: [number, number][][] });
        x.push(zScore(def.id, traits[def.id], prev.ref[def.id]));
        y.push(input.caught / input.shown);
      }
      tellScores[def.id] = Math.max(0, pearson(x, y));
    }

    const sorted = Object.entries(tellScores)
      .filter(([, score]) => score >= 0.15)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2);

    for (const [id] of sorted) {
      tells.push(id as TraitId);
    }
  }

  const newTraits: Record<TraitId, { mean: number; spread: number }> = {} as Record<TraitId, { mean: number; spread: number }>;
  for (const def of TRAITS) {
    const p = prev.traits[def.id]!;
    let spread = p.spread;
    if (tells.includes(def.id)) {
      spread = spread * (1 - 0.35 * tellScores[def.id]);
    } else {
      spread = spread + 0.12 * (def.startSpread - spread);
    }
    spread = Math.min(Math.max(spread, def.minSpread), def.maxSpread);

    let mean = p.mean + gaussian(rng) * 0.5 * def.drift;
    mean = Math.min(Math.max(mean, def.meanMin), def.meanMax);

    newTraits[def.id] = { mean, spread };
  }

  let mutated: TraitId | null = null;
  let mutationDirection: 'higher' | 'lower' | undefined;
  const candidates = TRAITS.filter((t) => !tells.includes(t.id));
  if (candidates.length > 0) {
    const trait = candidates[Math.floor(rng() * candidates.length)]!;
    const direction = rng() < 0.5 ? -1 : 1;
    const def = TRAIT_BY_ID[trait.id];
    newTraits[trait.id].mean = Math.min(
      Math.max(newTraits[trait.id].mean + direction * 2.5 * def.drift, def.meanMin),
      def.meanMax
    );
    mutated = trait.id;
    mutationDirection = direction > 0 ? 'higher' : 'lower';
  }

  const ref = computeRef(newTraits, newGen);

  const signature: Signature = {
    gen: newGen,
    traits: newTraits,
    ref,
    note: evolutionNote({
      tells,
      mutated,
      catchRate,
      hadEnoughData: eligible.length >= 8,
      direction: mutationDirection,
    }),
    tells,
    mutated,
  };

  return {
    signature,
    summary: {
      forgeries,
      judgments,
      catchRate,
      tells,
    },
  };
}