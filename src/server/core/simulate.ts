import { startSignature } from '../../shared/signature';
import { redis } from './redisClient';
import { genSigKey, latestGenKey } from './keys';

export async function simulateSeason(count: number): Promise<void> {
  const latestRaw = await redis.get(latestGenKey());
  const base = latestRaw ? parseInt(latestRaw, 10) : 0;

  for (let g = base - count; g < base; g++) {
    const exists = await redis.get(genSigKey(g));
    if (exists) {
      throw new Error('A season already exists');
    }
  }

  let prevSig = startSignature();
  for (let g = base - count; g < base; g++) {
    const sig = g === base - count
      ? { ...startSignature(), gen: g }
      : prevSig;

    await redis.set(genSigKey(g), JSON.stringify(sig));
    prevSig = sig;
  }

  await redis.set(latestGenKey(), String(base));
}