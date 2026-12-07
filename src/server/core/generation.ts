import { redis } from './redisClient';
import { startSignature, type Signature } from '../../shared/signature';
import { evolve } from '../../shared/evolution';
import {
  genSigKey,
  genClosedKey,
  genCloseFlagKey,
  latestGenKey,
  genSummaryKey,
  genForgeriesKey,
  forgeKey,
  forgeStatsKey,
} from './keys';
export async function getOrCreateSignature(gen: number): Promise<Signature> {
  const cached = await redis.get(genSigKey(gen));
  if (cached) {
    return JSON.parse(cached);
  }

  if (gen <= 0) {
    const sig = startSignature();
    await redis.set(genSigKey(0), JSON.stringify(sig));
    await redis.set(latestGenKey(), '0');
    return sig;
  }

  await getOrCreateSignature(gen - 1);
  return closeGeneration(gen - 1);
}

export async function closeGeneration(prev: number, simulated = false): Promise<Signature> {
  const wonRace = (await redis.incrBy(genCloseFlagKey(prev), 1)) === 1;
  if (!wonRace) {
    for (let i = 0; i < 5; i++) {
      const cached = await redis.get(genSigKey(prev + 1));
      if (cached) {
        return JSON.parse(cached);
      }
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    throw new Error(`Generation ${prev + 1} signature not ready after waiting`);
  }

  const prevSig = JSON.parse(
    (await redis.get(genSigKey(prev))) ?? '{}'
  ) as Signature;

  const forgeIds = await redis.zRange(
    genForgeriesKey(prev),
    0,
    499,
    { by: 'rank', reverse: true }
  );

  const inputs = [];
  for (const { member: id } of forgeIds) {
    const record = JSON.parse(
      (await redis.get(forgeKey(id))) ?? '{}'
    );
    const stats = await redis.hGetAll(forgeStatsKey(id));
    inputs.push({
      egg: record.egg,
      shown: parseInt(stats.shown ?? '0', 10),
      caught: parseInt(stats.caught ?? '0', 10),
      lateArchive: record.lateArchive,
    });
  }

  const eligible = inputs.filter((i) => !i.lateArchive && i.shown >= 3);
  const result = evolve(prevSig, eligible, prev + 1);

  await redis.set(genSigKey(prev + 1), JSON.stringify(result.signature));
  await redis.set(latestGenKey(), String(prev + 1));
  await redis.set(
    genSummaryKey(prev),
    JSON.stringify({
      gen: prev,
      ...result.summary,
      note: prevSig.note,
      simulated,
    })
  );
  await redis.set(genClosedKey(prev), '1');

  return result.signature as Signature;
}