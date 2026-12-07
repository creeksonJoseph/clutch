import { describe, expect, it } from 'vitest';
import { hostClutch, startSignature } from '../src/shared/signature';
import { inspectEggAgainstClutch } from '../src/shared/investigation';
import type { Egg } from '../src/shared/genome';

describe('egg investigation clues', () => {
  it('highlights a strong trait difference without revealing the answer', () => {
    const clutch = hostClutch(startSignature());
    const candidate: Egg = {
      ...clutch[0]!,
      speckleDensity: Math.min(60, clutch[0]!.speckleDensity + 25),
    };

    const clue = inspectEggAgainstClutch(candidate, clutch);
    expect(clue).toContain('more speckles');
    expect(clue).not.toContain('fake');
    expect(clue).not.toContain('forgery');
  });

  it('does not invent a giveaway when the egg matches the host reference', () => {
    const egg = hostClutch(startSignature())[0]!;
    const clue = inspectEggAgainstClutch(egg, [egg, egg, egg, egg]);
    expect(clue).toContain('sit close to the host clutch');
  });

  it('handles hue values that wrap around the end of the color wheel', () => {
    const base = hostClutch(startSignature())[0]!;
    const referenceEggs = [355, 2, 0, 4].map((baseHue) => ({ ...base, baseHue }));
    const candidate = { ...base, baseHue: 359 };
    const clue = inspectEggAgainstClutch(candidate, referenceEggs);
    expect(clue).toContain('sit close to the host clutch');
  });
});
