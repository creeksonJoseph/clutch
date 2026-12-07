import { redis } from './redisClient';
import { mulberry32, hashString } from '../../shared/rng';
import { hostEgg, type Signature } from '../../shared/signature';
import {
  BOT_PERSONALITIES,
  BOT_INSPECTION_DELAYS_MS,
  MAX_BOT_INSPECTIONS_PER_EGG,
  type BotPersonality,
} from '../../shared/bots';
import type { ForgeRecord } from '../../shared/types';
import type { Egg } from '../../shared/genome';
import { botJudgeWithPersonality } from './bots';
import { getOrCreateSignature } from './generation';
import {
  botStatsKey,
  forgeBotInspectorsKey,
  forgeBotLockKey,
  forgeBotLogKey,
  forgeKey,
  forgeStatsKey,
  genForgeriesKey,
  genHumansKey,
  userProfileKey,
} from './keys';

export type BotInspectionEntry = {
  botId: string;
  botName: string;
  caught: boolean;
  at: number;
};

export function selectInspectorCast(forgeId: string): BotPersonality[] {
  const rng = mulberry32(hashString(`cast:${forgeId}`));
  const pool = [...BOT_PERSONALITIES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  return pool.slice(0, MAX_BOT_INSPECTIONS_PER_EGG);
}

export async function getBotInspectionLog(forgeId: string): Promise<BotInspectionEntry[]> {
  const raw = await redis.get(forgeBotLogKey(forgeId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BotInspectionEntry[]) : [];
  } catch {
    return [];
  }
}

export async function processBotInspectionsForForge(
  forgeId: string,
  gen: number,
  sig: Signature,
  now = Date.now()
): Promise<BotInspectionEntry[]> {
  const raw = await redis.get(forgeKey(forgeId));
  if (!raw) return [];

  const record = JSON.parse(raw) as Partial<ForgeRecord>;
  if (record.isBot || !record.authorId || !record.egg) return [];

  const lockKey = forgeBotLockKey(forgeId);
  const wonLock = (await redis.incrBy(lockKey, 1)) === 1;
  if (!wonLock) {
    return getBotInspectionLog(forgeId);
  }

  try {
    await redis.expire(lockKey, 10);

    const log = await getBotInspectionLog(forgeId);
    if (log.length >= MAX_BOT_INSPECTIONS_PER_EGG) {
      return log;
    }

    const cast = selectInspectorCast(forgeId);
    const createdAt = typeof record.createdAt === 'number' ? record.createdAt : now;
    let changed = false;

    for (let idx = 0; idx < cast.length; idx++) {
      if (log.length >= MAX_BOT_INSPECTIONS_PER_EGG) break;

      const delay = BOT_INSPECTION_DELAYS_MS[idx] ?? BOT_INSPECTION_DELAYS_MS[BOT_INSPECTION_DELAYS_MS.length - 1]!;
      if (now < createdAt + delay) continue;

      const bot = cast[idx]!;
      const wonBot = (await redis.hIncrBy(forgeBotInspectorsKey(forgeId), bot.id, 1)) === 1;
      if (!wonBot) continue;

      const pickRng = mulberry32(hashString(`botinspect:${forgeId}:${bot.id}:idx`));
      const correctIndex = Math.floor(pickRng() * 5);
      const hostEggs = [0, 1, 2, 3].map((i) =>
        hostEgg(sig, hashString(`botinspect:${forgeId}:${bot.id}:h:${i}`))
      );
      const eggs = [...hostEggs];
      eggs.splice(correctIndex, 0, record.egg as Egg);

      const judgeRng = mulberry32(hashString(`botinspect:${forgeId}:${bot.id}:judge`));
      const picked = botJudgeWithPersonality(
        eggs as unknown as Record<string, unknown>[],
        sig,
        bot,
        judgeRng
      );
      const caught = picked === correctIndex;
      const wasFooled = !caught;

      await redis.hIncrBy(forgeStatsKey(forgeId), 'shown', 1);
      if (caught) {
        await redis.hIncrBy(forgeStatsKey(forgeId), 'caught', 1);
      }
      await redis.zIncrBy(genForgeriesKey(gen), forgeId, 1);

      await redis.hIncrBy(userProfileKey(record.authorId), 'mineShown', 1);
      if (wasFooled) {
        await redis.hIncrBy(userProfileKey(record.authorId), 'mineFooled', 1);
      }

      await redis.hIncrBy(botStatsKey(bot.id), 'judged', 1);
      if (caught) {
        await redis.hIncrBy(botStatsKey(bot.id), 'caught', 1);
      }

      log.push({
        botId: bot.id,
        botName: bot.name,
        caught,
        at: now,
      });
      changed = true;
    }

    if (changed) {
      await redis.set(forgeBotLogKey(forgeId), JSON.stringify(log));
    }

    return log;
  } finally {
    await redis.del(lockKey);
  }
}

export async function processDueBotInspections(
  gen: number,
  now = Date.now()
): Promise<number> {
  const humans = await redis.hGetAll(genHumansKey(gen));
  const ids = Object.keys(humans);
  if (ids.length === 0) return 0;

  const sig = await getOrCreateSignature(gen);
  let total = 0;
  for (const id of ids) {
    const before = (await getBotInspectionLog(id)).length;
    const after = (await processBotInspectionsForForge(id, gen, sig, now)).length;
    if (after > before) {
      total += after - before;
    }
  }
  return total;
}
