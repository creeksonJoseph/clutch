import { describe, expect, it } from 'vitest';
import { botForgery, botJudge } from '../src/server/core/bots';
import { compareSignatures, evolve, pearson } from '../src/shared/evolution';
import { hostEgg, startSignature, type Signature } from '../src/shared/signature';
import { hashString, mulberry32 } from '../src/shared/rng';
import { extractTraits, TRAITS, zScore, type TraitId } from '../src/shared/traits';
import type { Egg } from '../src/shared/genome';

function withSpeckleSize(egg: Egg, speckleSize: number): Egg {
  return { ...egg, speckleSize };
}

function makeEvolutionInputs(sig: Signature, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const egg = withSpeckleSize(
      hostEgg(sig, hashString(`evolution-input:${index}`)),
      4 + index * 0.35
    );
    const shown = 10;
    const caught = index + 1;
    return { egg, shown, caught };
  });
}

function averageForgeryDistance(sig: Signature, skill: number): number {
  let total = 0;
  for (let i = 0; i < 200; i++) {
    const record = botForgery(sig, skill, hashString(`forger:${skill}:${i}`));
    const measured = extractTraits(record.egg as Egg);
    total += TRAITS.reduce(
      (sum, trait) => sum + zScore(trait.id, measured[trait.id], sig.ref[trait.id]),
      0
    );
  }
  return total / 200;
}

function judgeAccuracy(sig: Signature, skill: number): number {
  let caught = 0;
  for (let i = 0; i < 300; i++) {
    const forged = botForgery(sig, 0.2, hashString(`judge-forgery:${i}`));
    const correctIndex = i % 5;
    const eggs: Egg[] = [0, 1, 2, 3].map((slot) =>
      hostEgg(sig, hashString(`judge-host:${i}:${slot}`))
    );
    eggs.splice(correctIndex, 0, forged.egg as Egg);
    const picked = botJudge(
      eggs as unknown as Record<string, unknown>[],
      sig,
      skill,
      mulberry32(hashString(`judge:${i}`))
    );
    if (picked === correctIndex) caught++;
  }
  return caught / 300;
}

function runSimulatedSeason(): number[] {
  let sig = startSignature();
  const catchRates: number[] = [];

  for (let gen = 0; gen < 5; gen++) {
    const previousCatchRate = catchRates.at(-1) ?? 0.5;
    const skillMean = Math.min(Math.max(0.5 + (previousCatchRate - 0.5), 0.25), 0.85);
    const forgeries = Array.from({ length: 24 }, (_, index) => {
      const skill = Math.min(
        Math.max(skillMean + (index / 23 - 0.5) * 0.6, 0.05),
        0.95
      );
      return botForgery(sig, skill, hashString(`bot:${gen}:${index}`));
    });

    for (let index = 0; index < 12; index++) {
      const skill = 0.2 + (index / 11) * 0.7;
      forgeries.push(botForgery(sig, skill, hashString(`sim:${gen}:${index}`)));
    }

    const stats = forgeries.map(() => ({ shown: 0, caught: 0 }));
    const judgeRng = mulberry32(hashString(`season-judges:${gen}`));
    let judgments = 0;
    let totalCaught = 0;

    for (let judgment = 0; judgment < 150; judgment++) {
      const forgeryIndex = Math.floor(judgeRng() * forgeries.length);
      const record = forgeries[forgeryIndex]!;
      const correctIndex = Math.floor(judgeRng() * 5);
      const eggs: Egg[] = [0, 1, 2, 3].map((slot) =>
        hostEgg(sig, hashString(`season-host:${gen}:${judgment}:${slot}`))
      );
      eggs.splice(correctIndex, 0, record.egg as Egg);
      const judgeSkill = 0.2 + judgeRng() * 0.7;
      const picked = botJudge(
        eggs as unknown as Record<string, unknown>[],
        sig,
        judgeSkill,
        mulberry32(hashString(`season-judge:${gen}:${judgment}`))
      );
      const wasCaught = picked === correctIndex;
      stats[forgeryIndex]!.shown++;
      if (wasCaught) stats[forgeryIndex]!.caught++;
      judgments++;
      if (wasCaught) totalCaught++;
    }

    const inputs = forgeries.map((record, index) => ({
      egg: record.egg,
      ...stats[index]!,
    }));
    const catchRate = totalCaught / judgments;
    catchRates.push(catchRate);
    sig = evolve(sig, inputs, gen + 1).signature;
  }

  return catchRates;
}

describe('generation comparison', () => {
  it('explains which host traits became more consistent', () => {
    const previous = startSignature();
    // Keep the mean drift smaller than the spread change so this tests consistency.
    const current: Signature = {
      ...previous,
      gen: 1,
      traits: {
        ...previous.traits,
        speckleDensity: {
          mean: previous.traits.speckleDensity.mean + 1.0,
          spread: previous.traits.speckleDensity.spread * 0.6,
        },
      },
    };

    const changes = compareSignatures(previous, current);
    expect(changes[0]).toMatchObject({
      id: 'speckleDensity',
      description: 'Speckle count is becoming more consistent.',
    });
  });
});

describe('evolution math', () => {
  it('calculates Pearson correlation and handles zero variance', () => {
    expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 9);
    expect(pearson([2, 2, 2], [1, 2, 3])).toBe(0);
    expect(pearson([1, 2, 3], [4, 4, 4])).toBe(0);
  });

  it('identifies speckle size as a tell when catches rise with its deviation', () => {
    const sig = startSignature();
    const inputs = makeEvolutionInputs(sig, 10);
    const result = evolve(sig, inputs, 1);

    expect(result.signature.tells).toContain('speckleSize');
    expect(result.signature.traits.speckleSize!.spread).toBeLessThan(
      sig.traits.speckleSize!.spread
    );
  });

  it('relaxes spreads when fewer than eight forgeries are eligible', () => {
    const sig = startSignature();
    sig.traits.speckleSize!.spread *= 0.5;
    const result = evolve(sig, makeEvolutionInputs(sig, 7), 1);

    expect(result.signature.tells).toEqual([]);
    expect(result.signature.traits.speckleSize!.spread).toBeGreaterThan(
      sig.traits.speckleSize!.spread
    );
    expect(result.signature.traits.speckleSize!.spread).toBeLessThanOrEqual(
      TRAITS.find((trait) => trait.id === 'speckleSize')!.startSpread
    );
  });

  it('keeps all trait parameters finite and bounded over 30 generations', () => {
    let sig = startSignature();
    let seed = 1;

    for (let gen = 1; gen <= 30; gen++) {
      const rng = mulberry32(seed++);
      const inputs = Array.from({ length: 20 }, (_, index) => {
        const egg = hostEgg(sig, Math.floor(rng() * 4294967296));
        const shown = 3 + Math.floor(rng() * 12);
        return { egg, shown, caught: Math.floor(rng() * (shown + 1)) };
      });
      sig = evolve(sig, inputs, gen).signature;

      for (const trait of TRAITS) {
        const value = sig.traits[trait.id]!;
        expect(Number.isFinite(value.mean)).toBe(true);
        expect(Number.isFinite(value.spread)).toBe(true);
        expect(value.mean).toBeGreaterThanOrEqual(trait.meanMin);
        expect(value.mean).toBeLessThanOrEqual(trait.meanMax);
        expect(value.spread).toBeGreaterThanOrEqual(trait.minSpread);
        expect(value.spread).toBeLessThanOrEqual(trait.maxSpread);
      }
    }
  });

  it('is deterministic for the same signature, inputs, and generation', () => {
    const sig = startSignature();
    const inputs = makeEvolutionInputs(sig, 10);
    expect(evolve(sig, inputs, 4)).toEqual(evolve(sig, inputs, 4));
  });
});

describe('bot behavior', () => {
  it('makes high-skill forgeries closer to the host signature', () => {
    const sig = startSignature();
    expect(averageForgeryDistance(sig, 0.9)).toBeLessThan(
      averageForgeryDistance(sig, 0.1)
    );
  });

  it('makes high-skill judges catch more forgeries', () => {
    const sig = startSignature();
    expect(judgeAccuracy(sig, 0.9)).toBeGreaterThan(judgeAccuracy(sig, 0.2));
  });

  it('keeps simulated catch rates within the expected range for five generations', () => {
    const rates = runSimulatedSeason();
    expect(rates).toHaveLength(5);
    for (const rate of rates) {
      expect(rate).toBeGreaterThanOrEqual(0.45);
      expect(rate).toBeLessThanOrEqual(0.65);
    }
  });

  it('caps every evolved spread at one and a half times its tightened starting spread', () => {
    for (const trait of TRAITS) {
      expect(trait.maxSpread).toBeCloseTo(trait.startSpread * 1.5, 8);
    }
  });
});
