import { startSignature, hostEgg, computeRef } from '../../shared/signature';
import { mulberry32, hashString } from '../../shared/rng';
import { redis } from './redisClient';
import {
  genSigKey,
  genForgeriesKey,
  forgeStatsKey,
  forgeKey,
  latestGenKey,
} from './keys';
import { storeForgery } from './forgeries';
import { seedBots, botForgery, botJudge } from './bots';
import { closeGeneration } from './generation';
import type { Signature } from '../../shared/signature';
import type { Egg } from '../../shared/genome';
import type { ForgeRecord } from '../../shared/types';

export async function simulateSeason(count: number): Promise<boolean> {
  const latestRaw = await redis.get(latestGenKey());
  const base = latestRaw ? parseInt(latestRaw, 10) : 0;

  for (let g = base - count; g < base; g++) {
    const exists = await redis.get(genSigKey(g));
    if (exists) {
      return false;
    }
  }

  let prevSig: Signature | null = null;
  for (let g = base - count; g < base; g++) {
    let sig: Signature;
    if (g === base - count) {
      sig = startSignature();
      sig.gen = g;
      sig.ref = computeRef(sig.traits, g);
    } else {
      sig = prevSig!;
    }
    await redis.set(genSigKey(g), JSON.stringify(sig));

    await seedBots(g, storeForgery);

    const forgeIds: string[] = [];
    for (let i = 0; i < 24; i++) forgeIds.push(`b-${g}-${i}`);
    for (let n = 0; n < 12; n++) {
      const skill = 0.2 + (n / 11) * 0.7;
      const botRec = botForgery(sig, skill, hashString(`sim:${g}:${n}`));
      const rec: ForgeRecord = {
        id: `s-${g}-${n}`,
        gen: g,
        authorId: null,
        authorName: null,
        isBot: true,
        botSkill: skill,
        egg: botRec.egg,
        createdAt: Date.now(),
        lateArchive: false,
      };
      await storeForgery(rec);
      forgeIds.push(`s-${g}-${n}`);
    }

    for (let j = 0; j < 150; j++) {
      const fid = forgeIds[Math.floor(Math.random() * forgeIds.length)]!;
      const recRaw = await redis.get(forgeKey(fid));
      const rec = JSON.parse(recRaw ?? '{}') as { egg: unknown };
      const hostEggs = [0, 1, 2, 3].map((i) =>
        hostEgg(sig, hashString(`sim:${g}:${j}:${i}`))
      );
      const correctIndex = Math.floor(Math.random() * 5);
      const eggs = [...hostEggs];
      eggs.splice(correctIndex, 0, rec.egg as Egg);
      const skill = 0.2 + Math.random() * 0.7;
      const rng = mulberry32(hashString(`simjudge:${g}:${j}`));
      const picked = botJudge(eggs as unknown as Record<string, unknown>[], sig, skill, rng);
      const caught = picked === correctIndex;
      await redis.hIncrBy(forgeStatsKey(fid), 'shown', 1);
      if (caught) {
        await redis.hIncrBy(forgeStatsKey(fid), 'caught', 1);
      }
      await redis.zIncrBy(genForgeriesKey(g), fid, 1);
    }

    prevSig = await closeGeneration(g, true);
  }

  await redis.set(latestGenKey(), String(base));
  return true;
}
