import { redis } from './redisClient';
import type { ForgeRecord } from '../../shared/types';
import {
  forgeKey,
  forgeStatsKey,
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
    const records = await Promise.all(
      filtered.slice(0, 10).map(({ member: id }) =>
        redis.get(forgeKey(id)).then((raw) => JSON.parse(raw ?? '{}'))
      )
    );
    records.sort((a, b) => (a.botSkill ?? 1) - (b.botSkill ?? 1));
    const chosen = records[0];
    return chosen ? (chosen as ForgeRecord) : null;
  }

  const chosen = filtered[Math.floor(Math.random() * filtered.length)]!;
  const chosenId = chosen.member;
  const raw = await redis.get(forgeKey(chosenId));
  return raw ? (JSON.parse(raw) as ForgeRecord) : null;
}