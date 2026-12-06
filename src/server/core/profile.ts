import { redis } from './redisClient';
import { userProfileKey } from './keys';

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