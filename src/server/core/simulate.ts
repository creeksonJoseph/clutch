import { hostEgg } from '../../shared/signature';
import { mulberry32, hashString } from '../../shared/rng';
import { redis } from './redisClient';
import {
  genForgeriesKey,
  forgeStatsKey,
  forgeKey,
  latestGenKey,
  genClosedKey,
} from './keys';
import { storeForgery } from './forgeries';
import { seedBots, botForgery, botJudge } from './bots';
import { closeGeneration, getOrCreateSignature } from './generation';
import type { Egg } from '../../shared/genome';
import type { ForgeRecord } from '../../shared/types';

export async function simulateSeason(count: number): Promise<boolean> {
  const latestRaw = await redis.get(latestGenKey());
  const base = latestRaw ? parseInt(latestRaw, 10) : 0;

  // Only one simulated season per install, and never on top of real evolution.
  if ((await redis.get('season:done')) || (await redis.get(genClosedKey(base)))) {
    return false;
  }

  // Simulate generations base..base+count-1. Closing each one evolves the next, so the playable
  // generation ends up as base+count and every simulated generation has a visible summary.
  // Generation numbers never go below zero, because the history loader only reads gen >= 0.
  await getOrCreateSignature(base);
  for (let g = base; g < base + count; g++) {
    const sig = await getOrCreateSignature(g);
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
      const pickRng = mulberry32(hashString(`simpick:${g}:${j}`));
      const fid = forgeIds[Math.floor(pickRng() * forgeIds.length)]!;
      const recRaw = await redis.get(forgeKey(fid));
      const rec = JSON.parse(recRaw ?? '{}') as { egg: unknown };
      const hostEggs = [0, 1, 2, 3].map((i) =>
        hostEgg(sig, hashString(`sim:${g}:${j}:${i}`))
      );
      const correctIndex = Math.floor(pickRng() * 5);
      const eggs = [...hostEggs];
      eggs.splice(correctIndex, 0, rec.egg as Egg);
      const skill = 0.2 + pickRng() * 0.7;
      const rng = mulberry32(hashString(`simjudge:${g}:${j}`));
      const picked = botJudge(eggs as unknown as Record<string, unknown>[], sig, skill, rng);
      const caught = picked === correctIndex;
      await redis.hIncrBy(forgeStatsKey(fid), 'shown', 1);
      if (caught) {
        await redis.hIncrBy(forgeStatsKey(fid), 'caught', 1);
      }
      await redis.zIncrBy(genForgeriesKey(g), fid, 1);
    }

    await closeGeneration(g, true);
  }

  await redis.set('season:done', '1');
  return true;
}
