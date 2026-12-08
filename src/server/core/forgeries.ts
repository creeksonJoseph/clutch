import { redis } from './redisClient';
import type { BotRival, ForgeRecord, PlayerRivalRecord } from '../../shared/types';
import { BOT_PERSONALITY_BY_ID } from '../../shared/bots';
import {
  forgeKey,
  forgeStatsKey,
  genBotsKey,
  genForgeriesKey,
  genHumansKey,
  genUserSeenKey,
  genUserRivalsKey,
  genUserRivalStatsKey,
} from './keys';

export async function storeForgery(rec: ForgeRecord): Promise<void> {
  await redis.set(forgeKey(rec.id), JSON.stringify(rec));
  await redis.hSet(forgeStatsKey(rec.id), { shown: '0', caught: '0' });
  await redis.zAdd(genForgeriesKey(rec.gen), { member: rec.id, score: 0 });
  if (!rec.isBot) {
    await redis.hSet(genHumansKey(rec.gen), { [rec.id]: '1' });
  }
}

export type HallOfForger = {
  name: string;
  foolRate: number;
  shown: number;
};

export async function getHallOfForgers(gen: number): Promise<HallOfForger[]> {
  const humans = await redis.hGetAll(genHumansKey(gen));
  const ids = Object.keys(humans);
  const players = new Map<string, { name: string; shown: number; caught: number }>();

  await Promise.all(ids.map(async (id) => {
    const [raw, stats] = await Promise.all([
      redis.get(forgeKey(id)),
      redis.hGetAll(forgeStatsKey(id)),
    ]);
    if (!raw) return;

    const record = JSON.parse(raw) as ForgeRecord;
    if (record.isBot || !record.authorId) return;
    const shown = parseInt(stats.shown ?? '0', 10);
    const caught = parseInt(stats.caught ?? '0', 10);
    const existing = players.get(record.authorId) ?? {
      name: record.authorName?.trim() || 'Anonymous forger',
      shown: 0,
      caught: 0,
    };
    existing.shown += shown;
    existing.caught += caught;
    players.set(record.authorId, existing);
  }));

  return [...players.values()]
    .filter((player) => player.shown >= 5)
    .map((player) => ({
      name: player.name,
      foolRate: Math.max(0, Math.min(1, (player.shown - player.caught) / player.shown)),
      shown: player.shown,
    }))
    .sort((a, b) =>
      b.foolRate - a.foolRate || b.shown - a.shown || a.name.localeCompare(b.name)
    )
    .slice(0, 5);
}

export async function getBotRivals(gen: number): Promise<BotRival[]> {
  const botsMap = await redis.hGetAll(genBotsKey(gen));
  const grouped = new Map<string, { personality: (typeof BOT_PERSONALITY_BY_ID)[string]; shown: number; caught: number }>();

  await Promise.all(Object.entries(botsMap).map(async ([forgeId, botId]) => {
    const personality = BOT_PERSONALITY_BY_ID[botId];
    if (!personality) return;
    const stats = await redis.hGetAll(forgeStatsKey(forgeId));
    const current = grouped.get(botId) ?? { personality, shown: 0, caught: 0 };
    current.shown += parseInt(stats.shown ?? '0', 10);
    current.caught += parseInt(stats.caught ?? '0', 10);
    grouped.set(botId, current);
  }));

  return [...grouped.values()]
    .map(({ personality, shown, caught }) => ({
      id: personality.id,
      name: personality.name,
      title: personality.title,
      style: personality.style,
      foolRate: shown > 0 ? Math.max(0, Math.min(1, (shown - caught) / shown)) : 0.5,
      shown,
      isBot: true as const,
    }))
    .sort((a, b) => b.foolRate - a.foolRate || b.shown - a.shown || a.name.localeCompare(b.name));
}

export async function getPlayerRivalRecords(gen: number, uid: string): Promise<PlayerRivalRecord[]> {
  const encountered = await redis.hGetAll(genUserRivalsKey(gen, uid));
  const entries = await Promise.all(Object.entries(encountered).map(async ([rivalId, lastEncounter]) => {
    const personality = BOT_PERSONALITY_BY_ID[rivalId];
    if (!personality) return null;
    const stats = await redis.hGetAll(genUserRivalStatsKey(gen, uid, rivalId));
    return {
      id: rivalId,
      name: personality.name,
      title: personality.title,
      style: personality.style,
      encounters: parseInt(stats.encounters ?? '0', 10),
      caught: parseInt(stats.caught ?? '0', 10),
      fooled: parseInt(stats.fooled ?? '0', 10),
      lastEncounter: parseInt(lastEncounter, 10) || 0,
    };
  }));

  return entries
    .filter((entry): entry is PlayerRivalRecord => entry !== null)
    .sort((a, b) => b.encounters - a.encounters || b.lastEncounter - a.lastEncounter);
}

export async function pickSpotlightForgery(
  gen: number,
  uid: string,
  rivalId: string
): Promise<ForgeRecord | null> {
  const candidates = await redis.zRange(genForgeriesKey(gen), 0, -1);
  const seen = await redis.hGetAll(genUserSeenKey(gen, uid));
  for (const { member: id } of candidates) {
    if (seen[id]) continue;
    const raw = await redis.get(forgeKey(id));
    if (!raw) continue;
    const record = JSON.parse(raw) as ForgeRecord;
    if (record.isBot && record.authorId === rivalId && record.egg) return record;
  }
  return null;
}

export async function pickForgery(
  gen: number,
  uid: string,
  nestNo: number
): Promise<ForgeRecord | null> {
  const candidates = await redis.zRange(genForgeriesKey(gen), 0, -1);
  const seen = await redis.hGetAll(genUserSeenKey(gen, uid));
  const unseen = candidates.filter(({ member: id }) => !seen[id]);

  const records = (await Promise.all(unseen.map(async ({ member: id }) => {
    const raw = await redis.get(forgeKey(id));
    if (!raw) return null;
    const record = JSON.parse(raw) as ForgeRecord;
    return record.authorId === uid ? null : record;
  }))).filter((record): record is ForgeRecord => record !== null && !!record.egg);

  if (records.length === 0) return null;

  if (nestNo === 1) {
    const encountered = await redis.hGetAll(genUserRivalsKey(gen, uid));
    const rematches = records.filter((record) => record.isBot && !!record.authorId && !!encountered[record.authorId]);
    if (rematches.length > 0) {
      return rematches[Math.floor(Math.random() * rematches.length)] ?? null;
    }
    records.sort((a, b) => (a.botSkill ?? 1) - (b.botSkill ?? 1));
    return records[0] ?? null;
  }

  return records[Math.floor(Math.random() * records.length)] ?? null;
}


export type PreviousGenerationChampion = {
  egg: unknown;
  fooled: number;
  shown: number;
  foolRate: number;
  gen: number;
};

export async function getPreviousGenerationChampion(
  gen: number
): Promise<PreviousGenerationChampion | null> {
  if (gen < 0) return null;
  const entries = await redis.zRange(genForgeriesKey(gen), 0, -1);
  const candidates = await Promise.all(entries.map(async ({ member }) => {
    const [raw, stats] = await Promise.all([
      redis.get(forgeKey(member)),
      redis.hGetAll(forgeStatsKey(member)),
    ]);
    if (!raw) return null;
    const record = JSON.parse(raw) as ForgeRecord;
    if (!record.egg) return null;
    const shown = parseInt(stats.shown ?? '0', 10);
    if (shown < 5) return null;
    const caught = parseInt(stats.caught ?? '0', 10);
    const fooled = Math.max(0, shown - caught);
    return { egg: record.egg, fooled, shown, foolRate: fooled / shown, gen };
  }));
  return candidates
    .filter((candidate): candidate is PreviousGenerationChampion => candidate !== null)
    .sort((a, b) => b.foolRate - a.foolRate || b.shown - a.shown)[0] ?? null;
}
