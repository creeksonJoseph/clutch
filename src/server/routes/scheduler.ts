import { Hono } from 'hono';
import { redis } from '@devvit/web/server';
import { getOrCreateSignature } from '../core/generation';
import { seedBots } from '../core/bots';
import { processDueBotInspections } from '../core/botInspector';
import { storeForgery } from '../core/forgeries';
import { createPost } from '../core/post';
import { latestGenKey, cycleKey } from '../core/keys';

export const scheduler = new Hono();

scheduler.post('/daily-cycle', async (c) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const wonRace = (await redis.incrBy(cycleKey(today), 1)) === 1;
    if (!wonRace) {
      return c.json({ status: 'ok', message: 'Daily cycle already ran today' }, 200);
    }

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

scheduler.post('/bot-inspect', async (c) => {
  try {
    const latestRaw = await redis.get(latestGenKey());
    const currentGen = latestRaw ? parseInt(latestRaw, 10) : 0;
    let processed = await processDueBotInspections(currentGen);
    if (currentGen > 0) {
      processed += await processDueBotInspections(currentGen - 1);
    }
    return c.json({ status: 'ok', processed }, 200);
  } catch (err) {
    console.error('Bot inspect scheduler error:', err);
    return c.json({ status: 'error', message: 'Bot inspection failed' }, 500);
  }
});