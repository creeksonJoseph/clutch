import type { Egg } from './genome';
import { extractTraits, TRAITS, type TraitId } from './traits';
import { tellText } from './copy';

const NEUTRAL_CLUE = "This egg's markings sit close to the host clutch. It could still be a very convincing fake.";

function circularMean(values: number[]): number {
  const radians = values.map((value) => value * Math.PI / 180);
  const sin = radians.reduce((sum, value) => sum + Math.sin(value), 0) / values.length;
  const cos = radians.reduce((sum, value) => sum + Math.cos(value), 0) / values.length;
  return (Math.atan2(sin, cos) * 180 / Math.PI + 360) % 360;
}

function hueDelta(value: number, mean: number): number {
  return ((value - mean + 540) % 360) - 180;
}

/**
 * Give one useful, non-conclusive clue about an egg compared with the genuine
 * host clutch. The player still has to decide whether the egg is a forgery.
 */
export function inspectEggAgainstClutch(egg: Egg, hostEggs: Egg[]): string {
  if (hostEggs.length < 2) return NEUTRAL_CLUE;

  const candidate = extractTraits(egg);
  const references = hostEggs.map(extractTraits);
  let strongest: { trait: TraitId; delta: number; strength: number } | null = null;

  for (const def of TRAITS) {
    const values = references.map((reference) => reference[def.id]);
    const mean = def.id === 'baseHue'
      ? circularMean(values)
      : values.reduce((sum, value) => sum + value, 0) / values.length;
    const delta = def.id === 'baseHue'
      ? hueDelta(candidate[def.id], mean)
      : candidate[def.id] - mean;
    const variance = values.reduce((sum, value) => {
      const difference = def.id === 'baseHue' ? hueDelta(value, mean) : value - mean;
      return sum + difference ** 2;
    }, 0) / values.length;
    const spread = Math.max(Math.sqrt(variance), (def.max - def.min) * 0.08);
    const strength = Math.abs(delta) / spread;

    if (!strongest || strength > strongest.strength) {
      strongest = { trait: def.id, delta, strength };
    }
  }

  if (!strongest || strongest.strength < 1.15) return NEUTRAL_CLUE;

  const direction = strongest.delta > 0 ? 'higher' : 'lower';
  const detail = tellText(strongest.trait, direction)
    .replace(/^The giveaway:\\s*/, '')
    .replace('than the hosts usually have.', 'than the host clutch usually has.');

  return `On closer look, this egg has ${detail}`;
}
