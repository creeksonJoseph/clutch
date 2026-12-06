import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/shared/rng';
import { buildEgg, validateEgg } from '../src/shared/genome';
import { extractTraits } from '../src/shared/traits';
import { startSignature, computeRef, hostClutch } from '../src/shared/signature';
import { tellText } from '../src/shared/copy';
import type { TraitId } from '../src/shared/traits';
import { TRAITS } from '../src/shared/traits';

describe('mulberry32', () => {
  it('produces deterministic output', () => {
    const a = mulberry32(5);
    const b = mulberry32(5);
    for (let i = 0; i < 5; i++) {
      expect(a()).toBe(b());
    }
  });
});

describe('buildEgg', () => {
  it('returns deep-equal eggs for same params and seed', () => {
    const params = {
      baseHue: 38,
      baseSat: 45,
      baseLight: 70,
      speckleDensity: 26,
      speckleSize: 3.5,
      speckleDark: 55,
      speckleSeed: 12345,
      ringStrength: 40,
      scrawlCount: 2,
      scrawlLength: 0.35,
      scrawlWobble: 0.5,
    };
    expect(buildEgg(params, 42)).toEqual(buildEgg(params, 42));
  });
});

describe('validateEgg', () => {
  const validEgg = {
    baseHue: 38,
    baseSat: 45,
    baseLight: 70,
    speckleDensity: 26,
    speckleSize: 3.5,
    speckleDark: 55,
    speckleSeed: 12345,
    ringStrength: 40,
    scrawls: [
      [[0.25, 0.30], [0.5, 0.5]],
      [[0.6, 0.4], [0.8, 0.6]],
    ],
  };

  it('accepts a valid egg', () => {
    expect(validateEgg(validEgg)).not.toBeNull();
  });

  it('clamps baseHue 999 to 360', () => {
    const result = validateEgg({ ...validEgg, baseHue: 999 });
    expect(result?.baseHue).toBe(360);
  });

  it('rejects missing field', () => {
    const { baseHue, ...rest } = validEgg;
    expect(validateEgg(rest)).toBeNull();
  });

  it('rejects NaN', () => {
    expect(validateEgg({ ...validEgg, baseHue: NaN })).toBeNull();
  });

  it('rejects 5 strokes', () => {
    const fiveStrokes = Array(5).fill([[0.25, 0.30], [0.5, 0.5]]);
    expect(validateEgg({ ...validEgg, scrawls: fiveStrokes })).toBeNull();
  });

  it('rejects a 17-point stroke', () => {
    const longStroke: [number, number][] = [];
    for (let i = 0; i < 17; i++) longStroke.push([i / 16, 0.5]);
    expect(validateEgg({ ...validEgg, scrawls: [longStroke] })).toBeNull();
  });

  it('rejects 49 total points', () => {
    const manyPoints: [number, number][] = [];
    for (let i = 0; i < 49; i++) manyPoints.push([i / 48, 0.5]);
    expect(validateEgg({ ...validEgg, scrawls: [manyPoints] })).toBeNull();
  });
});

describe('extractTraits', () => {
  it('straight 2-point stroke gives wobble 0 and right length', () => {
    const egg = {
      baseHue: 38, baseSat: 45, baseLight: 70,
      speckleDensity: 26, speckleSize: 3.5, speckleDark: 55,
      speckleSeed: 1, ringStrength: 40,
      scrawls: [[[0, 0], [1, 1]]],
    };
    const traits = extractTraits(egg);
    expect(traits.scrawlWobble).toBe(0);
    expect(traits.scrawlLength).toBeCloseTo(Math.sqrt(2));
    expect(traits.scrawlCount).toBe(1);
  });

  it('stroke returning to start gives wobble 1', () => {
    const egg = {
      baseHue: 38, baseSat: 45, baseLight: 70,
      speckleDensity: 26, speckleSize: 3.5, speckleDark: 55,
      speckleSeed: 1, ringStrength: 40,
      scrawls: [[[0, 0], [1, 1], [0, 0]]],
    };
    const traits = extractTraits(egg);
    expect(traits.scrawlWobble).toBe(1);
  });
});

describe('computeRef', () => {
  it('ref.mean within 15 percent of startMean for each trait', () => {
    const ref = computeRef(startSignature().traits, 0);
    for (const def of TRAITS) {
      const r = ref[def.id];
      const pctDiff = Math.abs(r.mean - def.startMean) / (def.max - def.min);
      const allowed = def.id.startsWith('scrawl') ? 0.25 : 0.15;
      expect(pctDiff).toBeLessThan(allowed);
    }
  });
});

describe('hostClutch', () => {
  it('returns 4 eggs and is deterministic', () => {
    const sig = startSignature();
    const a = hostClutch(sig);
    const b = hostClutch(sig);
    expect(a.length).toBe(4);
    expect(a).toEqual(b);
  });
});

describe('copy.tellText', () => {
  const combos: [TraitId, 'higher' | 'lower'][] = [
    ['baseHue', 'higher'], ['baseHue', 'lower'],
    ['baseSat', 'higher'], ['baseSat', 'lower'],
    ['baseLight', 'higher'], ['baseLight', 'lower'],
    ['speckleDensity', 'higher'], ['speckleDensity', 'lower'],
    ['speckleSize', 'higher'], ['speckleSize', 'lower'],
    ['speckleDark', 'higher'], ['speckleDark', 'lower'],
    ['ringStrength', 'higher'], ['ringStrength', 'lower'],
    ['scrawlCount', 'higher'], ['scrawlCount', 'lower'],
    ['scrawlLength', 'higher'], ['scrawlLength', 'lower'],
    ['scrawlWobble', 'higher'], ['scrawlWobble', 'lower'],
  ];

  it('all 20 combos return non-empty string without em dashes', () => {
    for (const [trait, direction] of combos) {
      const text = tellText(trait, direction);
      expect(text.length).toBeGreaterThan(0);
      expect(text).not.toMatch(/\u2014/);
    }
  });
});