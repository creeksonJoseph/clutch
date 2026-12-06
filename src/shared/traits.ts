export type TraitId =
  | 'baseHue'
  | 'baseSat'
  | 'baseLight'
  | 'speckleDensity'
  | 'speckleSize'
  | 'speckleDark'
  | 'ringStrength'
  | 'scrawlCount'
  | 'scrawlLength'
  | 'scrawlWobble';

export type TraitDef = {
  id: TraitId;
  label: string;
  min: number;
  max: number;
  startMean: number;
  startSpread: number;
  meanMin: number;
  meanMax: number;
  minSpread: number;
  maxSpread: number;
  drift: number;
};

export const TRAITS: TraitDef[] = [
  { id: 'baseHue', label: 'base color', min: 0, max: 360, startMean: 38, startSpread: 12, meanMin: 30, meanMax: 330, minSpread: 3, maxSpread: 24, drift: 10 },
  { id: 'baseSat', label: 'color richness', min: 0, max: 100, startMean: 45, startSpread: 10, meanMin: 15, meanMax: 85, minSpread: 2, maxSpread: 18, drift: 4 },
  { id: 'baseLight', label: 'brightness', min: 0, max: 100, startMean: 70, startSpread: 8, meanMin: 40, meanMax: 88, minSpread: 2, maxSpread: 14, drift: 3 },
  { id: 'speckleDensity', label: 'speckle count', min: 0, max: 60, startMean: 26, startSpread: 8, meanMin: 8, meanMax: 48, minSpread: 2, maxSpread: 14, drift: 3 },
  { id: 'speckleSize', label: 'speckle size', min: 1, max: 10, startMean: 3.5, startSpread: 1.0, meanMin: 1.5, meanMax: 7, minSpread: 0.3, maxSpread: 2.0, drift: 0.4 },
  { id: 'speckleDark', label: 'speckle darkness', min: 0, max: 100, startMean: 55, startSpread: 12, meanMin: 20, meanMax: 85, minSpread: 3, maxSpread: 20, drift: 4 },
  { id: 'ringStrength', label: 'ring strength', min: 0, max: 100, startMean: 40, startSpread: 15, meanMin: 10, meanMax: 80, minSpread: 3, maxSpread: 25, drift: 5 },
  { id: 'scrawlCount', label: 'scrawl count', min: 0, max: 4, startMean: 2, startSpread: 0.8, meanMin: 1, meanMax: 3, minSpread: 0.2, maxSpread: 1.2, drift: 0.3 },
  { id: 'scrawlLength', label: 'scrawl length', min: 0.08, max: 0.9, startMean: 0.35, startSpread: 0.08, meanMin: 0.15, meanMax: 0.7, minSpread: 0.02, maxSpread: 0.14, drift: 0.03 },
  { id: 'scrawlWobble', label: 'scrawl wobble', min: 0, max: 1, startMean: 0.5, startSpread: 0.15, meanMin: 0.15, meanMax: 0.85, minSpread: 0.03, maxSpread: 0.25, drift: 0.05 },
];

export const TRAIT_BY_ID: Record<TraitId, TraitDef> = Object.fromEntries(
  TRAITS.map((t) => [t.id, t])
) as Record<TraitId, TraitDef>;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function pathLength(stroke: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i]![0] - stroke[i - 1]![0];
    const dy = stroke[i]![1] - stroke[i - 1]![1];
    total += Math.sqrt(dx * dx + dy * dy);
  }
  return total;
}

function wobble(stroke: [number, number][]): number {
  const first = stroke[0]!;
  const last = stroke[stroke.length - 1]!;
  const chord = Math.sqrt((last[0] - first[0]) ** 2 + (last[1] - first[1]) ** 2);
  if (chord < 0.001) return 1;
  return clamp(pathLength(stroke) / chord - 1, 0, 1);
}

export function extractTraits(egg: { baseHue: number; baseSat: number; baseLight: number; speckleDensity: number; speckleSize: number; speckleDark: number; speckleSeed: number; ringStrength: number; scrawls: [number, number][][] }): Record<TraitId, number> {
  return {
    baseHue: egg.baseHue,
    baseSat: egg.baseSat,
    baseLight: egg.baseLight,
    speckleDensity: egg.speckleDensity,
    speckleSize: egg.speckleSize,
    speckleDark: egg.speckleDark,
    ringStrength: egg.ringStrength,
    scrawlCount: egg.scrawls.length,
    scrawlLength: egg.scrawls.length > 0
      ? egg.scrawls.reduce((sum, stroke) => sum + pathLength(stroke), 0) / egg.scrawls.length
      : 0,
    scrawlWobble: egg.scrawls.length > 0
      ? egg.scrawls.reduce((sum, stroke) => sum + wobble(stroke), 0) / egg.scrawls.length
      : 0,
  };
}

export function zScore(id: TraitId, value: number, ref: { mean: number; sd: number }): number {
  const def = TRAIT_BY_ID[id]!;
  const range = def.max - def.min;
  const sd = Math.max(ref.sd, 0.02 * range);
  return Math.abs(value - ref.mean) / sd;
}