import { redis } from './redisClient';
import { userProfileKey, genUserCycleKey, genUserCycleJudgedKey, genUserJudgedKey, genUserForgeIdKey } from './keys';

export async function completeDay(
  uid: string,
  gen: number,
  archive: boolean
): Promise<{ streak: number }> {
  const profile = await redis.hGetAll(userProfileKey(uid));
  const lastGen = parseInt(profile.lastGen ?? '-1', 10);
  let streak = parseInt(profile.streak ?? '0', 10);

  if (!archive) {
    if (lastGen !== gen) {
      if (lastGen === gen - 1) {
        streak += 1;
      } else {
        streak = 1;
      }
    }
    await redis.hSet(userProfileKey(uid), {
      streak: String(streak),
      lastGen: String(gen),
      days: String(parseInt(profile.days ?? '0', 10) + 1),
      forged: String(parseInt(profile.forged ?? '0', 10) + 1),
    });
  }

  return { streak };
}

export type BroodState = { cycle: number; cycleJudged: number };

/**
 * Read or migrate a player's current three-investigation brood.
 * Older players had one three-nest session and one egg per generation.
 */
export async function getBroodState(gen: number, uid: string): Promise<BroodState> {
  const cycleKey = genUserCycleKey(gen, uid);
  const cycleJudgedKey = genUserCycleJudgedKey(gen, uid);
  const [cycleRaw, cycleJudgedRaw] = await Promise.all([
    redis.get(cycleKey),
    redis.get(cycleJudgedKey),
  ]);

  if (cycleRaw !== undefined && cycleJudgedRaw !== undefined) {
    return {
      cycle: Math.max(0, parseInt(cycleRaw, 10) || 0),
      cycleJudged: Math.max(0, Math.min(3, parseInt(cycleJudgedRaw, 10) || 0)),
    };
  }

  const [judgedRaw, latestForgeId] = await Promise.all([
    redis.get(genUserJudgedKey(gen, uid)),
    redis.get(genUserForgeIdKey(gen, uid)),
  ]);
  const judged = judgedRaw ? Math.max(0, parseInt(judgedRaw, 10) || 0) : 0;
  const cycle = Math.floor(judged / 3);
  let cycleJudged = judged % 3;

  // A legacy player who completed the old three-nest + one-egg flow starts a fresh brood.
  if (judged >= 3 && latestForgeId) {
    cycleJudged = 0;
  } else if (judged >= 3) {
    cycleJudged = 3;
  }

  await redis.set(cycleKey, String(cycle));
  await redis.set(cycleJudgedKey, String(cycleJudged));
  return { cycle, cycleJudged };
}

export async function advanceBrood(gen: number, uid: string): Promise<BroodState> {
  const current = await getBroodState(gen, uid);
  const next = { cycle: current.cycle + 1, cycleJudged: 0 };
  await redis.set(genUserCycleKey(gen, uid), String(next.cycle));
  await redis.set(genUserCycleJudgedKey(gen, uid), '0');
  return next;
}
