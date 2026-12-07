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
}