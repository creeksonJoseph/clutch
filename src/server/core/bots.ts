import { redis } from './redisClient';
import { mulberry32, hashString } from '../../shared/rng';
import { sampleParams } from '../../shared/signature';
import { buildEgg } from '../../shared/genome';
import type { ForgeRecord } from '../../shared/types';
import type { Signature } from '../../shared/signature';
import { TRAITS, TRAIT_BY_ID, type TraitId } from '../../shared/traits';
import { BOT_PERSONALITIES, type BotPersonality } from '../../shared/bots';
import { botStatsKey, genBotsKey } from './keys';

export function botForgery(
  sig: Signature,
  skill: number,
  seed: number
): ForgeRecord {
  const rng = mulberry32(seed);
  const p = sampleParams(sig, rng);
  const traitIds = TRAITS.map((t) => t.id) as TraitId[];
  const blindSpot = traitIds[Math.floor(rng() * traitIds.length)]!;
  const spread = sig.traits[blindSpot]!.spread;
  p[blindSpot] = Math.min(
    Math.max(p[blindSpot] + (rng() < 0.5 ? -1 : 1) * 2 * spread, 0),
    100
  );

  const errScale = 0.3 + 2.2 * (1 - skill);
  for (const key of traitIds) {
    const t = TRAIT_BY_ID[key];
    const pTrait = sig.traits[key]!;
    const err = gaussian(rng) * errScale * pTrait.spread;
    p[key] = Math.min(Math.max(p[key] + err, t.min), t.max);
  }

  const egg = buildEgg(p as never, Math.floor(rng() * 4294967296));
  return {
    id: `b-${sig.gen}-${seed}`,
    gen: sig.gen,
    authorId: null,
    authorName: null,
    isBot: true,
    botSkill: skill,
    egg,
    createdAt: Date.now(),
    lateArchive: false,
  };
}

function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function botJudge(
  nest: Record<string, unknown>[],
  sig: Signature,
  skill: number,
  rng: () => number
): number {
  const traitIds = TRAITS.map((t) => t.id) as TraitId[];
  const chosen: TraitId[] = [];
  while (chosen.length < 3 && chosen.length < traitIds.length) {
    const t = traitIds[Math.floor(rng() * traitIds.length)]!;
    if (!chosen.includes(t)) chosen.push(t);
  }
  const weights = chosen.map(() => 0.5 + rng());

  let bestIndex = 0;
  let bestOddness = -Infinity;
  for (let i = 0; i < nest.length; i++) {
    const egg = nest[i]!;
    let oddness = 0;
    for (let j = 0; j < chosen.length; j++) {
      const trait = chosen[j]!;
      const eggValue = Number((egg as Record<string, unknown>)[trait]) || 0;
      const refMean = (sig.ref[trait]?.mean ?? 0) as number;
      const spread = sig.traits[trait]?.spread ?? 1;
      oddness += weights[j]! * Math.abs(eggValue - refMean) / Math.max(spread, 0.001);    }
    oddness += gaussian(rng) * (0.2 + 1.5 * (1 - skill));
    if (oddness > bestOddness) {
      bestOddness = oddness;
      bestIndex = i;
    }
  }
  return bestIndex;
}

export function botJudgeWithPersonality(
  nest: Record<string, unknown>[],
  sig: Signature,
  bot: BotPersonality,
  rng: () => number
): number {
  const traitIds = TRAITS.map((t) => t.id) as TraitId[];
  const chosen: TraitId[] = [];
  for (const ft of bot.focusTraits) {
    if (chosen.length < 2 && rng() < 0.85) {
      chosen.push(ft);
    }
  }
  while (chosen.length < 3 && chosen.length < traitIds.length) {
    const t = traitIds[Math.floor(rng() * traitIds.length)]!;
    if (!chosen.includes(t)) chosen.push(t);
  }
  const weights = chosen.map((t) => {
    const base = 0.5 + rng();
    return bot.focusTraits.includes(t) ? base * 1.4 : base;
  });

  let bestIndex = 0;
  let bestOddness = -Infinity;
  for (let i = 0; i < nest.length; i++) {
    const egg = nest[i]!;
    let oddness = 0;
    for (let j = 0; j < chosen.length; j++) {
      const trait = chosen[j]!;
      const eggValue = Number((egg as Record<string, unknown>)[trait]) || 0;
      const refMean = (sig.ref[trait]?.mean ?? 0) as number;
      const spread = sig.traits[trait]?.spread ?? 1;
      oddness += weights[j]! * Math.abs(eggValue - refMean) / Math.max(spread, 0.001);
    }
    oddness += gaussian(rng) * (0.2 + 1.5 * (1 - bot.judgeSkill));
    if (oddness > bestOddness) {
      bestOddness = oddness;
      bestIndex = i;
    }
  }
  return bestIndex;
}

export async function seedBots(
  gen: number,
  storeForgery: (rec: ForgeRecord) => Promise<void>
): Promise<void> {
  const wonRace = (await redis.incrBy(`gen:${gen}:seeded`, 1)) === 1;
  if (!wonRace) return;

  const prevSummaryRaw = await redis.get(`gen:${gen - 1}:summary`);
  let prevCatchRate = 0.5;
  if (prevSummaryRaw) {
    const summary = JSON.parse(prevSummaryRaw);
    prevCatchRate = summary.catchRate ?? 0.5;
  }

  const skillMean = Math.min(Math.max(0.5 + (prevCatchRate - 0.5), 0.25), 0.85);
  const sig = JSON.parse(
    (await redis.get(`gen:${gen}:sig`)) ?? '{}'
  ) as Signature;

  for (let i = 0; i < 24; i++) {
    const personality = BOT_PERSONALITIES[i];
    const skill = personality
      ? personality.forgeSkill
      : Math.min(Math.max(skillMean + (i / 23 - 0.5) * 0.6, 0.05), 0.95);
    const rec = botForgery(sig, skill, hashString(`bot:${gen}:${i}`));
    rec.id = `b-${gen}-${i}`;
    rec.authorId = personality ? personality.id : `bot-wild-${i}`;
    rec.authorName = personality ? personality.name : `Wild Cuckoo #${i - BOT_PERSONALITIES.length + 1}`;
    await storeForgery(rec);
    if (personality) {
      await redis.hSet(genBotsKey(gen), { [rec.id]: personality.id });
      await redis.hIncrBy(botStatsKey(personality.id), 'forged', 1);
    }
  }
}

/**
 * Add a fresh batch of anonymous rival eggs when a player has inspected the
 * current pool. This keeps solo and low-traffic games playable indefinitely.
 */
export async function replenishBotPool(
  gen: number,
  sig: Signature,
  storeForgery: (rec: ForgeRecord) => Promise<void>,
  batchSize = 12
): Promise<void> {
  const end = await redis.incrBy(`gen:${gen}:wildPoolCount`, batchSize);
  const start = end - batchSize + 1;

  for (let index = start; index <= end; index++) {
    const skill = Math.min(0.9, 0.2 + ((index * 17) % 65) / 100);
    const record = botForgery(sig, skill, hashString(`wild-rival:${gen}:${index}`));
    record.id = `b-${gen}-wild-${index}`;
    record.authorId = `bot-wild-${index}`;
    record.authorName = `Wild Cuckoo #${index}`;
    await storeForgery(record);
  }
}
