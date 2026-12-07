import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, redis } from '@devvit/web/server';
import { createPost } from '../core/post';
import { getOrCreateSignature } from '../core/generation';
import { seedBots } from '../core/bots';
import { storeForgery } from '../core/forgeries';
import { latestGenKey } from '../core/keys';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const latestRaw = await redis.get(latestGenKey());
    const gen = latestRaw ? parseInt(latestRaw, 10) : 0;
    await getOrCreateSignature(gen);
    await seedBots(gen, storeForgery);
    const post = await createPost(gen);

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id.replace(/^t3_/, '')}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/fast-forward', async (c) => {
  try {
    const { simulateSeason } = await import('../core/simulate');
    const ran = await simulateSeason(5);
    if (!ran) {
      return c.json<UiResponse>(
        {
          showToast: 'A season already exists',
        },
        200
      );
    }

    const latestRaw = await redis.get(latestGenKey());
    const gen = latestRaw ? parseInt(latestRaw, 10) : 0;
    await getOrCreateSignature(gen);
    await seedBots(gen, storeForgery);
    const post = await createPost(gen);

    return c.json<UiResponse>(
      {
        showToast: 'Simulated season complete',
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id.replace(/^t3_/, '')}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error running fast-forward: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to run simulated season',
      },
      400
    );
  }
});