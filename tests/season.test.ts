import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@devvit/web/server', async () => await import('../local/mocks/devvit-server'));

import { runAs, resetStore, redis } from '../local/mocks/devvit-server';
import { app } from '../local/app';
import { getOrCreateSignature } from '../src/server/core/generation';
import { seedBots } from '../src/server/core/bots';
import { storeForgery } from '../src/server/core/forgeries';
import { simulateSeason } from '../src/server/core/simulate';
import { createPost } from '../src/server/core/post';
import { completeDay } from '../src/server/core/profile';

type Json = Record<string, any>;
const ctx = { userId: 't2_alice', username: 'alice', subredditName: 'clutch_test' };

async function get(postId: string, path: string) {
  return runAs({ ...ctx, postId }, async () => {
    const res = await app.request(path);
    return { status: res.status, json: (await res.json()) as Json };
  });
}

beforeEach(() => resetStore());

describe('daily participation', () => {
  it('counts one completed day per generation even when the player lays multiple eggs', async () => {
    await runAs(ctx, async () => {
      const first = await completeDay('alice', 2, false);
      const second = await completeDay('alice', 2, false);
      const archive = await completeDay('alice', 3, true);
      const profile = await redis.hGetAll('user:alice:profile');

      expect(first.streak).toBe(1);
      expect(second.streak).toBe(1);
      expect(archive.streak).toBe(1);
      expect(profile).toMatchObject({
        lastGen: '2',
        streak: '1',
        days: '1',
        forged: '1',
      });
    });
  });
});

describe('simulated season', () => {
  it('produces visible, non-negative, simulated history and advances the playable generation', async () => {
    await runAs(ctx, async () => {
      await getOrCreateSignature(0);
      await seedBots(0, storeForgery);
      expect(await simulateSeason(5)).toBe(true);
      expect(await redis.get('latest:gen')).toBe('5');
    });

    const post = await runAs(ctx, () => createPost(5));
    const init = await get(post.id, '/api/init');
    expect(init.status).toBe(200);
    expect(init.json.gen).toBe(5);
    expect(init.json.archive).toBe(false);
    expect(init.json.history).toHaveLength(5);
    for (const h of init.json.history) {
      expect(h.gen).toBeGreaterThanOrEqual(0);
      expect(h.simulated).toBe(true);
      expect(h.catchRate).toBeGreaterThan(0.15);
      expect(h.catchRate).toBeLessThan(0.9);
    }
  });

  it('refuses to run twice', async () => {
    await runAs(ctx, async () => {
      await getOrCreateSignature(0);
      expect(await simulateSeason(3)).toBe(true);
      expect(await simulateSeason(3)).toBe(false);
    });
  });

  it('the evolved signature actually differs from generation 0', async () => {
    const sigs = await runAs(ctx, async () => {
      await getOrCreateSignature(0);
      await simulateSeason(5);
      return [await getOrCreateSignature(0), await getOrCreateSignature(5)];
    });
    expect(JSON.stringify(sigs[0]!.traits)).not.toEqual(JSON.stringify(sigs[1]!.traits));
    expect(sigs[1]!.note.length).toBeGreaterThan(10);
  });
});
