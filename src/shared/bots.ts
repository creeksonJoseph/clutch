import type { TraitId } from './traits';

export type BotPersonality = {
  id: string;
  name: string;
  title: string;
  judgeSkill: number;
  forgeSkill: number;
  focusTraits: TraitId[];
  style: string;
};

export const BOT_PERSONALITIES: readonly BotPersonality[] = [
  {
    id: 'bot-prof-peck',
    name: 'Professor Peck',
    title: 'Hawk-eyed ornithologist',
    judgeSkill: 0.92,
    forgeSkill: 0.72,
    focusTraits: ['speckleSize', 'speckleDensity', 'ringStrength'],
    style: 'Measures every speckle and rarely misses a tell.',
  },
  {
    id: 'bot-cuckoo-zero',
    name: 'Cuckoo Zero',
    title: 'Master counterfeiter',
    judgeSkill: 0.62,
    forgeSkill: 0.9,
    focusTraits: ['scrawlCount', 'scrawlLength', 'scrawlWobble'],
    style: 'Crafts near-perfect shells with steady scrawls.',
  },
  {
    id: 'bot-mother-hen',
    name: 'Mother Hen',
    title: 'Cautious nest-keeper',
    judgeSkill: 0.68,
    forgeSkill: 0.5,
    focusTraits: ['baseHue', 'baseSat', 'baseLight'],
    style: 'Guards the clutch closely and spots off-color shells.',
  },
  {
    id: 'bot-magpie-pip',
    name: 'Magpie Pip',
    title: 'Ring & blotch watcher',
    judgeSkill: 0.52,
    forgeSkill: 0.64,
    focusTraits: ['ringStrength', 'speckleDark'],
    style: 'Fixates on blotchy rings and dark speckles.',
  },
  {
    id: 'bot-wrenny',
    name: 'Wrenny',
    title: 'Hasty fledgling',
    judgeSkill: 0.4,
    forgeSkill: 0.28,
    focusTraits: ['baseLight', 'scrawlWobble'],
    style: 'Picks quickly on gut feel and often rushes.',
  },
  {
    id: 'bot-blind-beak',
    name: 'Blind Beak',
    title: 'Easily fooled',
    judgeSkill: 0.18,
    forgeSkill: 0.35,
    focusTraits: ['baseHue'],
    style: 'Squints at the nest and misses subtle tells.',
  },
];

export const BOT_PERSONALITY_BY_ID: Record<string, BotPersonality> = Object.fromEntries(
  BOT_PERSONALITIES.map((b) => [b.id, b])
);

export const MAX_BOT_INSPECTIONS_PER_EGG = 5;

export const BOT_INSPECTION_DELAYS_MS = [3_000, 15_000, 45_000, 90_000, 180_000] as const;
