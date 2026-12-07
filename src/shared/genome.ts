import { mulberry32 } from './rng';
import { round3, clamp } from './traits';

export type Stroke = [number, number][];

export type EggParams = {
  baseHue: number;
  baseSat: number;
  baseLight: number;
  speckleDensity: number;
  speckleSize: number;
  speckleDark: number;
  speckleSeed: number;
  ringStrength: number;
  scrawlCount: number;
  scrawlLength: number;
  scrawlWobble: number;
};

export type Egg = {
  baseHue: number;
  baseSat: number;
  baseLight: number;
  speckleDensity: number;
  speckleSize: number;
  speckleDark: number;
  speckleSeed: number;
  ringStrength: number;
  scrawls: Stroke[];
};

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

function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function buildEgg(p: EggParams, seed: number): Egg {
  const rng = mulberry32(seed);
  const n = Math.round(clamp(p.scrawlCount, 0, 4));
  const scrawls: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    scrawls.push(makeStroke(rng, p.scrawlLength, p.scrawlWobble));
  }
  const speckleSeed = Math.floor(rng() * 4294967296);
  return {
    baseHue: Math.round(clamp(p.baseHue, 0, 360)),
    baseSat: Math.round(clamp(p.baseSat, 0, 100)),
    baseLight: Math.round(clamp(p.baseLight, 0, 100)),
    speckleDensity: Math.round(clamp(p.speckleDensity, 0, 60)),
    speckleSize: Math.round(clamp(p.speckleSize, 1, 10) * 10) / 10,
    speckleDark: Math.round(clamp(p.speckleDark, 0, 100)),
    speckleSeed,
    ringStrength: Math.round(clamp(p.ringStrength, 0, 100)),
    scrawls,
  };
}

export function validateEgg(input: unknown): Egg | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const numericFields: Record<string, { min: number; max: number; integer?: boolean }> = {
    baseHue: { min: 0, max: 360, integer: true },
    baseSat: { min: 0, max: 100, integer: true },
    baseLight: { min: 0, max: 100, integer: true },
    speckleDensity: { min: 0, max: 60, integer: true },
    speckleSize: { min: 1, max: 10 },
    speckleDark: { min: 0, max: 100, integer: true },
    speckleSeed: { min: 0, max: 4294967295, integer: true },
    ringStrength: { min: 0, max: 100, integer: true },
  };
  const cleaned: Record<string, number> = {};
  for (const [field, def] of Object.entries(numericFields)) {
    const val = obj[field];
    if (typeof val !== 'number' || !Number.isFinite(val)) return null;
    let clamped = Math.min(Math.max(val, def.min), def.max);
    if (def.integer) clamped = Math.round(clamped);
    if (field === 'speckleSize') clamped = Math.round(clamped * 10) / 10;
    cleaned[field] = clamped;
  }
  const scrawls = obj.scrawls;
  if (!Array.isArray(scrawls)) return null;
  if (scrawls.length > 4) return null;
  let totalPoints = 0;
  const cleanedScrawls: Stroke[] = [];
  for (const stroke of scrawls) {
    if (!Array.isArray(stroke)) return null;
    if (stroke.length < 2 || stroke.length > 16) return null;
    let strokeLen = 0;
    for (let i = 0; i < stroke.length; i++) {
      const p = stroke[i];
      if (!Array.isArray(p) || p.length !== 2) return null;
      const [x, y] = p;
      if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
      if (i > 0) {
        const prev = stroke[i - 1]!;
        strokeLen += Math.sqrt((x - prev[0]) ** 2 + (y - prev[1]) ** 2);
      }
    }
    totalPoints += stroke.length;
    if (totalPoints > 48) return null;
    if (strokeLen < 0.03) continue;
    cleanedScrawls.push(stroke as [number, number][]);
  }
  return {
    baseHue: cleaned.baseHue!,
    baseSat: cleaned.baseSat!,
    baseLight: cleaned.baseLight!,
    speckleDensity: cleaned.speckleDensity!,
    speckleSize: cleaned.speckleSize!,
    speckleDark: cleaned.speckleDark!,
    speckleSeed: cleaned.speckleSeed!,
    ringStrength: cleaned.ringStrength!,
    scrawls: cleanedScrawls,
  };
}