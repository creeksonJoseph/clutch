import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@devvit/web/server', async () => await import('../local/mocks/devvit-server'));

import { runAs, resetStore, redis } from '../local/mocks/devvit-server';
import { app } from '../local/app';
import { getOrCreateSignature } from '../src/server/core/generation';
import { seedBots } from '../src/server/core/bots';
import { storeForgery } from '../src/server/core/forgeries';
import { createPost } from '../src/server/core/post';
import { hostEgg, startSignature } from '../src/shared/signature';
import { validateEgg } from '../src/shared/genome';
import { userProfileKey } from '../src/server/core/keys';

type Json = Record<string, any>;

async function call(user: string, postId: string, method: 'GET' | 'POST', path: string, body?: unknown) {
  return runAs({ userId: user, username: user, postId, subredditName: 'clutch_test' }, async () => {
    const res = await app.request(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: (await res.json()) as Json };
  });
}

async function internalCall(method: 'POST', path: string, body?: unknown) {
  return runAs({ subredditName: 'clutch_test' }, async () => {
    const res = await app.request(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: (await res.json()) as Json };
  });
}

const validEgg = () => hostEgg(startSignature(), 4242);

beforeEach(() => resetStore());

describe('menu and generation seeding reliability (regression for /api/round 409)', () => {
  it('post-create menu creates a playable post with bots seeded for the current generation', async () => {
    const res = await internalCall('POST', '/internal/menu/post-create');
    expect(res.status).toBe(200);
    expect(res.json.navigateTo).toMatch(/^https:\/\/reddit\.com\/r\/clutch_test\/comments\/local\d+$/);

    const postId = `t3_${String(res.json.navigateTo).split('/').pop()}`;
    const init = await call('alice', postId, 'GET', '/api/init');
    expect(init.status).toBe(200);
    expect(init.json.gen).toBe(0);

    const round = await call('alice', postId, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
  });

  it('fast-forward menu seeds bots on the resulting playable generation', async () => {
    const res = await internalCall('POST', '/internal/menu/fast-forward');
    expect(res.status).toBe(200);
    expect(res.json.showToast).toBe('Simulated season complete');

    const postId = `t3_${String(res.json.navigateTo).split('/').pop()}`;
    const init = await call('alice', postId, 'GET', '/api/init');
    expect(init.status).toBe(200);
    expect(init.json.gen).toBe(5);
    expect(init.json.history).toHaveLength(5);

    const round = await call('alice', postId, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
  });

  it('GET /api/round auto-seeds bots if a post points to an unseeded generation', async () => {
    await getOrCreateSignature(0);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    const round = await call('alice', post.id, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
  });
});

describe('concurrency, idempotency, and recovery', () => {
  it('concurrent GET /api/round requests return the same roundId and eggs', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    const [r1, r2] = await Promise.all([
      call('alice', post.id, 'GET', '/api/round'),
      call('alice', post.id, 'GET', '/api/round'),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r1.json.roundId).toBe(r2.json.roundId);
    expect(r1.json.eggs).toEqual(r2.json.eggs);
  });

  it('GET /api/round recovers if an open round references a missing forgery', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    await redis.set('gen:0:u:alice:open', 'brokenround1');
    await redis.set('round:brokenround1', JSON.stringify({
      gen: 0, uid: 'alice', forgeId: 'missing-forge', correctIndex: 0, n: 1,
    }));

    const round = await call('alice', post.id, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.roundId).not.toBe('brokenround1');
    expect(round.json.eggs).toHaveLength(5);
  });

  it('concurrent POST /api/forge requests only succeed once and increment profile once', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    for (let i = 0; i < 3; i++) {
      const round = await call('alice', post.id, 'GET', '/api/round');
      await call('alice', post.id, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    }

    const [f1, f2] = await Promise.all([
      call('alice', post.id, 'POST', '/api/forge', { egg: validEgg() }),
      call('alice', post.id, 'POST', '/api/forge', { egg: validEgg() }),
    ]);

    const statuses = [f1.status, f2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const profile = await redis.hGetAll(userProfileKey('alice'));
    expect(profile.days).toBe('1');
    expect(profile.forged).toBe('1');
  });

  it('daily-cycle scheduler is idempotent within the same UTC day', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);

    const first = await internalCall('POST', '/internal/scheduler/daily-cycle');
    expect(first.status).toBe(200);
    expect(await redis.get('latest:gen')).toBe('1');

    const second = await internalCall('POST', '/internal/scheduler/daily-cycle');
    expect(second.status).toBe(200);
    expect(second.json.message).toBe('Daily cycle already ran today');
    expect(await redis.get('latest:gen')).toBe('1');
  });
});

describe('accuracy and input validation', () => {
  it('judge and forge responses report accurate caught counts', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    let totalCaught = 0;
    for (let i = 0; i < 3; i++) {
      const round = await call('alice', post.id, 'GET', '/api/round');
      const judged = await call('alice', post.id, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
      if (judged.json.caught) totalCaught += 1;
      expect(judged.json.progress.caught).toBe(totalCaught);
    }

    const forge = await call('alice', post.id, 'POST', '/api/forge', { egg: validEgg() });
    expect(forge.status).toBe(200);
    expect(forge.json.progress.caught).toBe(totalCaught);
  });

  it('validateEgg rejects malformed stroke[0] safely without throwing', () => {
    const bad = { ...validEgg(), scrawls: [[null, [0.5, 0.5]]] };
    expect(validateEgg(bad)).toBeNull();
  });

  it('init and results return the unwrapped Egg object in myEgg.egg (not ForgeRecord)', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);
    const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

    for (let i = 0; i < 3; i++) {
      const round = await call('alice', post.id, 'GET', '/api/round');
      await call('alice', post.id, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    }

    const forgedEgg = validEgg();
    await call('alice', post.id, 'POST', '/api/forge', { egg: forgedEgg });

    const init = await call('alice', post.id, 'GET', '/api/init');
    expect(init.status).toBe(200);
    expect(init.json.myEgg.egg).toEqual(forgedEgg);
    expect(Array.isArray(init.json.myEgg.egg.scrawls)).toBe(true);

    const results = await call('alice', post.id, 'GET', '/api/results');
    expect(results.status).toBe(200);
    expect(results.json.myEgg.egg).toEqual(forgedEgg);
    expect(Array.isArray(results.json.myEgg.egg.scrawls)).toBe(true);
  });
});
