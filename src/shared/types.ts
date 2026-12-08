import type { TraitId } from './traits';

export type ErrorResponse = { status: 'error'; message: string };

export type Progress = {
  judged: number;
  caught: number;
  forged: boolean;
  nextNest: number | null;
  cycle?: number;
  cycleJudged?: number;
};

export type MyEgg = {
  id?: string;
  egg: unknown;
  shown: number;
  fooled: number;
  createdAt?: number;
};

export type HistoryItem = {
  gen: number;
  catchRate: number;
  note: string;
  simulated: boolean;
};

export type Tier = 'Hatchling' | 'Nestling' | 'Drongo' | 'Cuckoo Finch' | 'Master Mimic';

export type EvolutionChange = { id: TraitId; label: string; description: string; strength: number };

export type InitResponse = {
  gen: number;
  currentGen: number;
  archive: boolean;
  loggedIn: boolean;
  username: string | null;
  clutch: unknown[];
  previousClutch: unknown[];
  evolutionChanges: EvolutionChange[];
  note: string;
  progress: Progress;
  myEgg: MyEgg | null;
  streak: number;
  tier: Tier;
  history: HistoryItem[];
  subreddit: string;
  postUrl: string;
};

export type RivalSpotlightChallenge = {
  id: 'rival-spotlight';
  rivalId: string;
  rivalName: string;
  title: string;
  prompt: string;
};

export type RoundResponse = {
  roundId: string;
  nest: number;
  eggs: unknown[];
  challenge?: RivalSpotlightChallenge;
};

export type JudgeRequest = { roundId: string; pick: number };

export type JudgeResponse = {
  correctIndex: number;
  caught: boolean;
  tell: { trait: string; text: string } | null;
  forger: { name: string | null; isBot: boolean; familiar?: boolean; rivalId?: string | null };
  challengeResult?: { success: boolean; rivalName: string };
  forgeryStats: { shown: number; caught: number };
  progress: Progress;
};

export type ForgeRequest = { egg: unknown };

export type ForgeResponse = {
  myEgg: MyEgg;
  botInspections: BotInspectionSummary[];
  progress: Progress;
  streak: number;
  tier: Tier;
};

export type BotInspectionSummary = {
  botId: string;
  botName: string;
  caught: boolean;
  at: number;
};

export type BotRival = {
  id: string;
  name: string;
  title: string;
  style: string;
  foolRate: number;
  shown: number;
  isBot: true;
};

export type PlayerRivalRecord = {
  id: string;
  name: string;
  title: string;
  style: string;
  encounters: number;
  caught: number;
  fooled: number;
  lastEncounter: number;
};

export type MasteryStats = { judged: number; caught: number; mineShown: number; mineFooled: number };

export type ResultsResponse = {
  myEgg: MyEgg | null;
  myEggs?: MyEgg[];
  progress: Progress;
  streak: number;
  tier: Tier;
  generation: { forgeries: number; judgments: number; catchRate: number };
  board: { name: string; foolRate: number; shown: number }[];
  botInspections?: BotInspectionSummary[];
  botBoard?: BotRival[];
  rivalRecords?: PlayerRivalRecord[];
  challengeWins?: number;
  masteryStats?: MasteryStats;
  yesterdayChampion: { egg: unknown; fooled: number; shown: number; foolRate: number; gen: number } | null;
};

export type ForgeRecord = {
  id: string;
  gen: number;
  authorId: string | null;
  authorName: string | null;
  isBot: boolean;
  botSkill: number | null;
  egg: unknown;
  createdAt: number;
  lateArchive: boolean;
};

export type EvolutionInput = { egg: unknown; shown: number; caught: number };

export type GenSummary = {
  gen: number;
  forgeries: number;
  judgments: number;
  catchRate: number;
  note: string;
  tells: string[];
  simulated: boolean;
};
export type ForgeProbeRequest = { egg: unknown };
export type ForgeProbeResponse = { warmth: 0 | 1 | 2 | 3 | 4; probesLeft: number; hint: string };
