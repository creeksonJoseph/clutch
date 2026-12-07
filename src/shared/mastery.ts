export type MasteryMilestone = {
  title: string;
  count: number;
  successRate: number;
};

export type MasteryProgress = {
  currentTitle: string;
  next: MasteryMilestone | null;
  count: number;
  rate: number;
  countProgress: number;
};

export const DETECTIVE_MILESTONES: MasteryMilestone[] = [
  { title: 'Sharp Eye', count: 10, successRate: 0.7 },
  { title: 'Pattern Reader', count: 30, successRate: 0.75 },
  { title: 'Nest Guardian', count: 60, successRate: 0.8 },
];

export const FORGER_MILESTONES: MasteryMilestone[] = [
  { title: 'Convincing Cuckoo', count: 10, successRate: 0.6 },
  { title: 'Ghost Cuckoo', count: 30, successRate: 0.7 },
  { title: 'Perfect Mimic', count: 60, successRate: 0.8 },
];

export function getMasteryProgress(
  count: number,
  successes: number,
  milestones: MasteryMilestone[]
): MasteryProgress {
  const safeCount = Math.max(0, count);
  const rate = safeCount > 0 ? Math.min(1, Math.max(0, successes / safeCount)) : 0;
  let currentIndex = -1;

  milestones.forEach((milestone, index) => {
    if (safeCount >= milestone.count && rate >= milestone.successRate) currentIndex = index;
  });

  const next = milestones[currentIndex + 1] ?? null;
  return {
    currentTitle: currentIndex >= 0 ? milestones[currentIndex]!.title : 'In training',
    next,
    count: safeCount,
    rate,
    countProgress: next ? Math.min(1, safeCount / next.count) : 1,
  };
}

export function getDetectiveMastery(count: number, caught: number): MasteryProgress {
  return getMasteryProgress(count, caught, DETECTIVE_MILESTONES);
}

export function getForgerMastery(shown: number, fooled: number): MasteryProgress {
  return getMasteryProgress(shown, fooled, FORGER_MILESTONES);
}
