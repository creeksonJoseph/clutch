import { describe, expect, it } from 'vitest';
import { getDetectiveMastery, getForgerMastery } from '../src/shared/mastery';

describe('skill mastery', () => {
  it('requires both experience and accuracy before awarding detective titles', () => {
    const newPlayer = getDetectiveMastery(0, 0);
    expect(newPlayer.currentTitle).toBe('In training');
    expect(newPlayer.next?.title).toBe('Sharp Eye');

    const sharpEye = getDetectiveMastery(10, 7);
    expect(sharpEye.currentTitle).toBe('Sharp Eye');
    expect(sharpEye.next?.title).toBe('Pattern Reader');

    const notYetSharp = getDetectiveMastery(10, 6);
    expect(notYetSharp.currentTitle).toBe('In training');
    expect(notYetSharp.next?.title).toBe('Sharp Eye');
  });

  it('unlocks higher detective ranks only after the stronger threshold', () => {
    const patternReader = getDetectiveMastery(30, 24);
    expect(patternReader.currentTitle).toBe('Pattern Reader');
    expect(patternReader.next?.title).toBe('Nest Guardian');

    const nestGuardian = getDetectiveMastery(60, 48);
    expect(nestGuardian.currentTitle).toBe('Nest Guardian');
    expect(nestGuardian.next).toBeNull();
  });

  it('tracks deception using actual inspections and fooled judges', () => {
    const convincing = getForgerMastery(10, 6);
    expect(convincing.currentTitle).toBe('Convincing Cuckoo');
    expect(convincing.next?.title).toBe('Ghost Cuckoo');

    const ghost = getForgerMastery(30, 21);
    expect(ghost.currentTitle).toBe('Ghost Cuckoo');
    expect(ghost.next?.title).toBe('Perfect Mimic');
  });

  it('clamps invalid rates and negative counts safely', () => {
    const progress = getForgerMastery(-4, 20);
    expect(progress.count).toBe(0);
    expect(progress.rate).toBe(0);
    expect(progress.countProgress).toBe(0);
  });
});
