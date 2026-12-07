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
  genUserCycleJudgedKey,
  genUserCycleKey,
  genUserForgeIdKey,
} from './keys';
import { getBroodState } from './profile';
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
  const caughtCount = await redis.hIncrBy(forgeStatsKey(forgeId), 'caught', caught ? 1 : 0);

  await redis.zIncrBy(genForgeriesKey(gen), forgeId, 1);
  await redis.hSet(genUserSeenKey(gen, uid), { [forgeId]: '1' });

  const judged = await redis.incrBy(genUserJudgedKey(gen, uid), 1);
  const brood = await getBroodState(gen, uid);
  const cycleJudged = await redis.incrBy(genUserCycleJudgedKey(gen, uid), 1);
  await redis.hIncrBy(userProfileKey(uid), 'judged', 1);
  const judgedCaught = await redis.incrBy(genUserCaughtKey(gen, uid), caught ? 1 : 0);
  if (caught) {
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
    progress: {
      judged,
      caught: judgedCaught,
      forged: !!(await redis.get(genUserForgeIdKey(gen, uid))),
      nextNest: cycleJudged >= 3 ? null : cycleJudged + 1,
      cycle: brood.cycle,
      cycleJudged,
    },
    forgeryStats: { shown, caught: caughtCount },
  };
}

