import { redis } from './redisClient';
import type { BotRival, ForgeRecord } from '../../shared/types';
import { BOT_PERSONALITY_BY_ID } from '../../shared/bots';
import {
  forgeKey,
  forgeStatsKey,
  genBotsKey,
  genForgeriesKey,
  genHumansKey,
  genUserSeenKey,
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
  const entries = await Promise.all(ids.map(async (id) => {
    const [raw, stats] = await Promise.all([
      redis.get(forgeKey(id)),
      redis.hGetAll(forgeStatsKey(id)),
    ]);
    if (!raw) return null;

    const record = JSON.parse(raw) as ForgeRecord;
    const shown = parseInt(stats.shown ?? '0', 10);
    const caught = parseInt(stats.caught ?? '0', 10);
    if (record.isBot || !record.authorId || shown < 5) return null;

    return {
      name: record.authorName?.trim() || 'Anonymous forger',
      foolRate: Math.max(0, Math.min(1, (shown - caught) / shown)),
      shown,
    };
  }));

  return entries
    .filter((entry): entry is HallOfForger => entry !== null)
    .sort((a, b) =>
      b.foolRate - a.foolRate || b.shown - a.shown || a.name.localeCompare(b.name)
    )
    .slice(0, 5);
}

export async function getBotRivals(gen: number): Promise<BotRival[]> {
  const botsMap = await redis.hGetAll(genBotsKey(gen));
  const entries = await Promise.all(
    Object.entries(botsMap).map(async ([forgeId, botId]) => {
      const personality = BOT_PERSONALITY_BY_ID[botId];
      if (!personality) return null;
      const stats = await redis.hGetAll(forgeStatsKey(forgeId));
      const shown = parseInt(stats.shown ?? '0', 10);
      const caught = parseInt(stats.caught ?? '0', 10);
      const foolRate = shown > 0 ? Math.max(0, Math.min(1, (shown - caught) / shown)) : 0.5;
      return {
        id: personality.id,
        name: personality.name,
        title: personality.title,
        foolRate,
        shown,
        isBot: true as const,
      };
    })
  );

  return entries
    .filter((entry): entry is BotRival => entry !== null)
    .sort((a, b) => b.foolRate - a.foolRate || b.shown - a.shown || a.name.localeCompare(b.name));
}

export async function pickForgery(
  gen: number,
  uid: string,
  nestNo: number
): Promise<ForgeRecord | null> {
  const candidates = await redis.zRange(genForgeriesKey(gen), 0, 29);
  const seen = await redis.hGetAll(genUserSeenKey(gen, uid));
  const ownId = `h-${gen}-${uid}`;

  let filtered = candidates.filter(
    ({ member: id }) => !seen[id] && id !== ownId
  );

  if (filtered.length === 0) {
    const widened = await redis.zRange(genForgeriesKey(gen), 0, 99);
    filtered = widened.filter(
      ({ member: id }) => !seen[id] && id !== ownId
    );
  }

  if (filtered.length === 0) return null;

  if (nestNo === 1) {
    const rawRecords = await Promise.all(
      filtered.slice(0, 10).map(({ member: id }) =>
        redis.get(forgeKey(id)).then((raw) => (raw ? (JSON.parse(raw) as Partial<ForgeRecord>) : null))
      )
    );
    const records = rawRecords.filter(
      (r): r is ForgeRecord => !!r && typeof r.id === 'string' && !!r.egg
    );
    records.sort((a, b) => (a.botSkill ?? 1) - (b.botSkill ?? 1));
    const chosen = records[0];
    return chosen ?? null;
  }

  const chosen = filtered[Math.floor(Math.random() * filtered.length)]!;
  const chosenId = chosen.member;
  const raw = await redis.get(forgeKey(chosenId));
  return raw ? (JSON.parse(raw) as ForgeRecord) : null;
}