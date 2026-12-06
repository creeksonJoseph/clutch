import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context, redis } from '@devvit/web/server';
import { createPost } from '../core/post';
import { getOrCreateSignature } from '../core/generation';
import { seedBots } from '../core/bots';
import { storeForgery } from '../core/forgeries';
import { latestGenKey } from '../core/keys';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const input = await c.req.json<OnAppInstallRequest>();
    const genRaw = await redis.get(latestGenKey());
    const gen = genRaw ? parseInt(genRaw, 10) : 0;

    await getOrCreateSignature(gen);
    await seedBots(gen, storeForgery);

    const post = await createPost(gen);

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error on app install: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to initialize app',
      },
      400
    );
  }
});