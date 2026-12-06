import { Hono } from 'hono';
import { redis } from '@devvit/web/server';
import { getOrCreateSignature } from '../core/generation';
import { seedBots } from '../core/bots';
import { storeForgery } from '../core/forgeries';
import { createPost } from '../core/post';
import { latestGenKey } from '../core/keys';

export const scheduler = new Hono();

scheduler.post('/daily-cycle', async (c) => {
  try {
    const latestRaw = await redis.get(latestGenKey());
    const currentGen = latestRaw ? parseInt(latestRaw, 10) : 0;
    const newGen = currentGen + 1;

    await getOrCreateSignature(newGen);
    await seedBots(newGen, storeForgery);
    await createPost(newGen);

    return c.json({ status: 'ok' }, 200);
  } catch (err) {
    console.error(`Daily cycle error:`, err);
    return c.json({ status: 'error', message: 'Daily cycle failed' }, 500);
  }
});