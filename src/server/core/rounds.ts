import { redis } from './redisClient';
import {
  roundAnsweredKey,
  forgeStatsKey,
  genForgeriesKey,
  genUserSeenKey,
  genUserJudgedKey,
  genUserCaughtKey,
  genUserOpenKey,
  userProfileKey,
} from './keys';
import type { Progress } from '../../shared/types';

export async function recordJudgment(
  gen: number,
  uid: string,
  roundId: string,
  pick: number,
  correctIndex: number,
  forgeId: string,
  isAuthorHuman: boolean,
  authorId: string | null,
  wasFooled: boolean
): Promise<{ progress: Progress; forgeryStats: { shown: number; caught: number } }> {
  const wonRace = (await redis.incrBy(roundAnsweredKey(roundId), 1)) === 1;
  if (!wonRace) {
    throw new Error('Already answered');
  }

  const caught = pick === correctIndex;

  const shown = await redis.hIncrBy(forgeStatsKey(forgeId), 'shown', 1);
  let caughtCount = 0;
  if (caught) {
    caughtCount = await redis.hIncrBy(forgeStatsKey(forgeId), 'caught', 1);
  }

  await redis.zIncrBy(genForgeriesKey(gen), forgeId, 1);
  await redis.hSet(genUserSeenKey(gen, uid), { [forgeId]: '1' });

  const judged = await redis.incrBy(genUserJudgedKey(gen, uid), 1);
  let judgedCaught = 0;
  await redis.hIncrBy(userProfileKey(uid), 'judged', 1);
  if (caught) {
    judgedCaught = await redis.incrBy(genUserCaughtKey(gen, uid), 1);
    await redis.hIncrBy(userProfileKey(uid), 'caught', 1);
  }

  if (isAuthorHuman && authorId) {
    await redis.hIncrBy(userProfileKey(authorId), 'mineShown', 1);
    if (wasFooled) {
      await redis.hIncrBy(userProfileKey(authorId), 'mineFooled', 1);
    }
  }

  await redis.set(genUserOpenKey(gen, uid), '');

  return {
    progress: { judged, caught: judgedCaught, forged: false, nextNest: judged >= 3 ? null : judged + 1 },
    forgeryStats: { shown, caught: caughtCount },
  };
}

