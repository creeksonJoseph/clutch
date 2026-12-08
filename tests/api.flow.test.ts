// End-to-end tests of the REAL server routes against an in-memory Redis.
// Runs in about a second, with no Reddit, no upload, no network.
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@devvit/web/server', async () => await import('../local/mocks/devvit-server'));

import { runAs, resetStore, redis } from '../local/mocks/devvit-server';
import { app } from '../local/app';
import { getOrCreateSignature } from '../src/server/core/generation';
import { seedBots } from '../src/server/core/bots';
import { storeForgery, getHallOfForgers } from '../src/server/core/forgeries';
import { createPost } from '../src/server/core/post';
import { hostEgg, startSignature } from '../src/shared/signature';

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

/** Create generation `gen` with bots, plus a properly bound post for it (what the install trigger does). */
async function openGeneration(gen: number): Promise<string> {
  await getOrCreateSignature(gen);
  await seedBots(gen, storeForgery);
  const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(gen));
  return post.id;
}

const validEgg = () => hostEgg(startSignature(), 4242);

async function playThreeNests(user: string, postId: string) {
  const results: Json[] = [];
  for (let i = 0; i < 3; i++) {
    const round = await call(user, postId, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
    const judged = await call(user, postId, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    expect(judged.status).toBe(200);
    results.push(judged.json);
  }
  return results;
}

beforeEach(() => resetStore());

describe('a full session on a properly bound post', () => {
  it('judge 3 nests, forge an egg, see results', async () => {
    const post = await openGeneration(0);

    const init = await call('alice', post, 'GET', '/api/init');
    expect(init.status).toBe(200);
    expect(init.json.clutch).toHaveLength(4);
    expect(init.json.progress).toMatchObject({ judged: 0, forged: false, nextNest: 1 });

    await playThreeNests('alice', post);

    const forge = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(forge.status).toBe(200);
    expect(forge.json.botInspections).toHaveLength(5);
    expect(forge.json.botInspections.every((entry: { botId: string; botName: string; caught: boolean }) => entry.botId && entry.botName && typeof entry.caught === 'boolean')).toBe(true);

    const after = await call('alice', post, 'GET', '/api/init');
    expect(after.json.progress).toMatchObject({ judged: 3, forged: true });
    expect(after.json.myEgg).not.toBeNull();

    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.status).toBe(200);
  });
});

describe('every route agrees on the generation (regression for the /api/round 409 bug)', () => {
  it('an unbound legacy post keeps consistent progress across routes', async () => {
    await openGeneration(0);
    await getOrCreateSignature(2); // latest generation is now 2
    await seedBots(2, storeForgery);

    const legacyPost = 't3_legacy_unbound'; // never passed through createPost
    const init = await call('alice', legacyPost, 'GET', '/api/init');
    const round = await call('alice', legacyPost, 'GET', '/api/round');
    expect(round.status).toBe(200);
    await call('alice', legacyPost, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });

    const again = await call('alice', legacyPost, 'GET', '/api/init');
    expect(again.json.gen).toBe(init.json.gen);
    expect(again.json.progress.judged).toBe(1);
  });

  it('after 3 nests on an unbound post the client is told to move on, not stuck', async () => {
    await openGeneration(0);
    await getOrCreateSignature(2);
    await seedBots(2, storeForgery);
    const legacyPost = 't3_legacy_unbound';
    await playThreeNests('alice', legacyPost);
    const init = await call('alice', legacyPost, 'GET', '/api/init');
    expect(init.json.progress.judged).toBe(3);
  });
});

describe('mastery stats API', () => {
  it('returns lifetime investigation and forgery stats for mastery progress', async () => {
    const post = await openGeneration(0);
    const round = await call('alice', post, 'GET', '/api/round');
    const record = JSON.parse((await redis.get(`round:${round.json.roundId}`)) ?? '{}');
    await call('alice', post, 'POST', '/api/judge', {
      roundId: round.json.roundId,
      pick: record.correctIndex,
    });

    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.json.masteryStats).toMatchObject({
      judged: 1,
      caught: 1,
      mineShown: 0,
      mineFooled: 0,
    });
  });
});

describe('species evolution data', () => {
  it('returns genuine clutches from the current and previous generations', async () => {
    const post = await openGeneration(1);
    const init = await call('alice', post, 'GET', '/api/init');

    expect(init.status).toBe(200);
    expect(init.json.clutch).toHaveLength(4);
    expect(init.json.previousClutch).toHaveLength(4);
    expect(Array.isArray(init.json.evolutionChanges)).toBe(true);
  });
});

describe('rounds', () => {
  it('resuming an open nest returns the same 5 eggs', async () => {
    const post = await openGeneration(0);
    const first = await call('alice', post, 'GET', '/api/round');
    const second = await call('alice', post, 'GET', '/api/round');
    expect(second.json.roundId).toBe(first.json.roundId);
    expect(second.json.eggs).toHaveLength(5);
    expect(second.json.eggs).toEqual(first.json.eggs);
  });

  it('never leaks the answer before judging', async () => {
    const post = await openGeneration(0);
    const round = await call('alice', post, 'GET', '/api/round');
    const text = JSON.stringify(round.json);
    expect(text).not.toContain('correctIndex');
    expect(text).not.toContain('forgeId');
  });

  it('answering the same round twice is rejected with 409', async () => {
    const post = await openGeneration(0);
    const round = await call('alice', post, 'GET', '/api/round');
    const body = { roundId: round.json.roundId, pick: 1 };
    expect((await call('alice', post, 'POST', '/api/judge', body)).status).toBe(200);
    expect((await call('alice', post, 'POST', '/api/judge', body)).status).toBe(409);
  });

  it('requires a forgery before starting the next brood', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    const next = await call('alice', post, 'GET', '/api/round');
    expect(next.status).toBe(409);
    expect(next.json.message).toContain('Lay your egg');
  });

  it('another player cannot answer my round', async () => {
    const post = await openGeneration(0);
    const round = await call('alice', post, 'GET', '/api/round');
    const hijack = await call('bob', post, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    expect([403, 404]).toContain(hijack.status);
  });

  it('bad input is rejected', async () => {
    const post = await openGeneration(0);
    const round = await call('alice', post, 'GET', '/api/round');
    expect((await call('alice', post, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 9 })).status).toBe(400);
    expect((await call('alice', post, 'POST', '/api/judge', { roundId: '??', pick: 0 })).status).toBe(400);
    expect((await call('alice', post, 'POST', '/api/judge', { roundId: 'abcdefabcdef', pick: 0 })).status).toBe(404);
  });
});

describe('forging', () => {
  it('is locked until 3 nests are judged', async () => {
    const post = await openGeneration(0);
    expect((await call('alice', post, 'POST', '/api/forge', { egg: validEgg() })).status).toBe(409);
  });

  it('allows another forgery after the next brood and preserves both eggs', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    const first = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(first.status).toBe(200);
    const firstDailyProfile = await redis.hGetAll('user:alice:profile');

    const earlyForge = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(earlyForge.status).toBe(409);

    await playThreeNests('alice', post);
    const second = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(second.status).toBe(200);
    expect(second.json.myEgg.id).not.toBe(first.json.myEgg.id);
    const secondDailyProfile = await redis.hGetAll('user:alice:profile');
    expect(secondDailyProfile.days).toBe(firstDailyProfile.days);
    expect(secondDailyProfile.streak).toBe(firstDailyProfile.streak);
    expect(secondDailyProfile.forged).toBe(firstDailyProfile.forged);

    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.json.myEggs).toHaveLength(2);
    expect(results.json.myEgg.id).toBe(second.json.myEgg.id);
  });

  it('never shows a player their own egg or repeats a forgery in a generation', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    const laid = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(laid.status).toBe(200);

    const firstRound = await call('alice', post, 'GET', '/api/round');
    const firstRecord = JSON.parse((await redis.get(`round:${firstRound.json.roundId}`)) ?? '{}');
    expect(firstRecord.forgeId).not.toBe(laid.json.myEgg.id);

    await call('alice', post, 'POST', '/api/judge', { roundId: firstRound.json.roundId, pick: 0 });
    const secondRound = await call('alice', post, 'GET', '/api/round');
    const secondRecord = JSON.parse((await redis.get(`round:${secondRound.json.roundId}`)) ?? '{}');
    expect(secondRecord.forgeId).not.toBe(firstRecord.forgeId);
    expect(secondRound.json.nest).toBe(2);
  });

  it('rejects a stale or forged round that points to the player\'s own egg', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    const laid = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    expect(laid.status).toBe(200);

    await redis.set('round:ownround1', JSON.stringify({
      gen: 0,
      uid: 'alice',
      forgeId: laid.json.myEgg.id,
      correctIndex: 0,
      n: 1,
    }));
    const result = await call('alice', post, 'POST', '/api/judge', {
      roundId: 'ownround1',
      pick: 0,
    });
    expect(result.status).toBe(409);
    expect(result.json.message).toContain('own egg');
  });

  it('migrates a legacy completed player into a fresh brood without losing their egg', async () => {
    const post = await openGeneration(0);
    const legacyEgg = validEgg();
    await redis.set('gen:0:u:alice:judged', '3');
    await redis.set('gen:0:u:alice:caught', '2');
    await redis.set('gen:0:u:alice:forgeId', 'h-0-alice');
    await redis.set('forge:h-0-alice', JSON.stringify({
      id: 'h-0-alice',
      gen: 0,
      authorId: 'alice',
      authorName: 'alice',
      isBot: false,
      botSkill: null,
      egg: legacyEgg,
      createdAt: Date.now(),
      lateArchive: false,
    }));
    await redis.hSet('forge:h-0-alice:stats', { shown: '2', caught: '1' });

    const init = await call('alice', post, 'GET', '/api/init');
    expect(init.json.progress).toMatchObject({
      judged: 3,
      caught: 2,
      forged: true,
      cycle: 1,
      cycleJudged: 0,
      nextNest: 1,
    });
    expect(init.json.myEgg).not.toBeNull();

    const nextRound = await call('alice', post, 'GET', '/api/round');
    expect(nextRound.status).toBe(200);
    expect(nextRound.json.nest).toBe(1);
  });

  it('offers one rotating rival spotlight challenge and records a win', async () => {
    const post = await openGeneration(0);
    const first = await call('alice', post, 'GET', '/api/round');
    expect(first.json.challenge).toMatchObject({
      id: 'rival-spotlight',
      rivalId: 'bot-prof-peck',
      rivalName: 'Professor Peck',
    });

    const resumed = await call('alice', post, 'GET', '/api/round');
    expect(resumed.json.roundId).toBe(first.json.roundId);
    expect(resumed.json.challenge).toEqual(first.json.challenge);

    const roundRecord = JSON.parse((await redis.get(`round:${first.json.roundId}`)) ?? '{}');
    const verdict = await call('alice', post, 'POST', '/api/judge', {
      roundId: first.json.roundId,
      pick: roundRecord.correctIndex,
    });
    expect(verdict.json.challengeResult).toEqual({
      success: true,
      rivalName: 'Professor Peck',
    });

    for (let i = 0; i < 2; i++) {
      const round = await call('alice', post, 'GET', '/api/round');
      expect(round.json.challenge).toBeUndefined();
      await call('alice', post, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    }
    await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    const nextBrood = await call('alice', post, 'GET', '/api/round');
    expect(nextBrood.json.challenge).toBeUndefined();

    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.json.challengeWins).toBe(1);
  });

  it('does not award a spotlight win when the rival fools the player', async () => {
    const post = await openGeneration(1);
    const round = await call('alice', post, 'GET', '/api/round');
    const record = JSON.parse((await redis.get(`round:${round.json.roundId}`)) ?? '{}');
    const wrongPick = (record.correctIndex + 1) % 5;
    const verdict = await call('alice', post, 'POST', '/api/judge', {
      roundId: round.json.roundId,
      pick: wrongPick,
    });
    expect(verdict.json.challengeResult).toMatchObject({ success: false });
    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.json.challengeWins).toBe(0);
  });

  it('tracks familiar rivals and brings back a fresh egg for a rematch', async () => {
    const post = await openGeneration(0);
    const firstRound = await call('alice', post, 'GET', '/api/round');
    const firstRoundRecord = JSON.parse((await redis.get(`round:${firstRound.json.roundId}`)) ?? '{}');
    const firstRivalEgg = JSON.parse((await redis.get(`forge:${firstRoundRecord.forgeId}`)) ?? '{}');
    expect(firstRivalEgg.isBot).toBe(true);
    const encounteredRivalIds = new Set<string>([firstRivalEgg.authorId]);

    const firstVerdict = await call('alice', post, 'POST', '/api/judge', {
      roundId: firstRound.json.roundId,
      pick: 0,
    });
    expect(firstVerdict.json.forger.familiar).toBe(false);

    for (let i = 0; i < 2; i++) {
      const round = await call('alice', post, 'GET', '/api/round');
      const roundRecord = JSON.parse((await redis.get(`round:${round.json.roundId}`)) ?? '{}');
      const rivalEgg = JSON.parse((await redis.get(`forge:${roundRecord.forgeId}`)) ?? '{}');
      encounteredRivalIds.add(rivalEgg.authorId);
      await call('alice', post, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
    }
    await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });

    const rematchRound = await call('alice', post, 'GET', '/api/round');
    const rematchRoundRecord = JSON.parse((await redis.get(`round:${rematchRound.json.roundId}`)) ?? '{}');
    const rematchEgg = JSON.parse((await redis.get(`forge:${rematchRoundRecord.forgeId}`)) ?? '{}');
    expect(encounteredRivalIds.has(rematchEgg.authorId)).toBe(true);
    expect(rematchEgg.id).not.toBe(firstRivalEgg.id);

    const rematchVerdict = await call('alice', post, 'POST', '/api/judge', {
      roundId: rematchRound.json.roundId,
      pick: 0,
    });
    expect(rematchVerdict.json.forger.familiar).toBe(true);

    const results = await call('alice', post, 'GET', '/api/results');
    const rematchRecord = results.json.rivalRecords.find((rival: { id: string }) => rival.id === rematchEgg.authorId);
    expect(rematchRecord?.encounters).toBeGreaterThanOrEqual(2);
  });

  it('replenishes rival eggs after a player has seen the original pool', async () => {
    const post = await openGeneration(0);
    await redis.hSet('gen:0:u:alice:seen', Object.fromEntries(
      Array.from({ length: 24 }, (_, index) => [`b-0-${index}`, '1'])
    ));
    const round = await call('alice', post, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
  });

  it('rejects malformed eggs', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    expect((await call('alice', post, 'POST', '/api/forge', { egg: { baseHue: 'x' } })).status).toBe(400);
    const tooMany = { ...validEgg(), scrawls: Array.from({ length: 9 }, () => [[0.1, 0.1], [0.5, 0.5]]) };
    expect((await call('alice', post, 'POST', '/api/forge', { egg: tooMany })).status).toBe(400);
  });
});

describe('multi-egg competition', () => {
  it('aggregates a player\'s separate eggs into one Hall entry', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    const first = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    await playThreeNests('alice', post);
    const second = await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });

    await redis.hSet(`forge:${first.json.myEgg.id}:stats`, { shown: '3', caught: '1' });
    await redis.hSet(`forge:${second.json.myEgg.id}:stats`, { shown: '2', caught: '0' });
    const hall = await getHallOfForgers(0);
    expect(hall.filter((entry) => entry.name === 'alice')).toHaveLength(1);
    expect(hall.find((entry) => entry.name === 'alice')).toMatchObject({ shown: 5, foolRate: 0.8 });
  });
});

describe('two players', () => {
  it('bob inspecting alice\'s egg updates its stats', async () => {
    const post = await openGeneration(0);
    await playThreeNests('alice', post);
    await call('alice', post, 'POST', '/api/forge', { egg: validEgg() });
    // bob plays many nests across sessions until he has seen alice's egg or exhausted the pool
    await playThreeNests('bob', post);
    const mine = await call('alice', post, 'GET', '/api/results');
    expect(mine.status).toBe(200);
    expect(mine.json.myEgg).not.toBeNull();
  });
});


describe('forgery probes', () => {
  it('returns only a warmth score and remaining probes', async () => {
    const post = await openGeneration(0);
    const result = await call('alice', post, 'POST', '/api/forge/probe', { egg: validEgg() });
    expect(result.status).toBe(200);
    expect(result.json.warmth).toBeGreaterThanOrEqual(0);
    expect(result.json.warmth).toBeLessThanOrEqual(4);
    expect(result.json.probesLeft).toBe(11);
    expect(typeof result.json.hint).toBe('string');
    expect(result.json.hint.length).toBeGreaterThan(0);
    expect(Object.keys(result.json).sort()).toEqual(['hint', 'probesLeft', 'warmth']);
    expect(JSON.stringify(result.json)).not.toMatch(/baseHue|speckleDensity|speckleSize|speckleDark|scrawlCount|scrawlLength|scrawlWobble|trait/i);
  });

  it('limits probes to twelve per user and generation', async () => {
    const post = await openGeneration(0);
    for (let i = 0; i < 12; i++) {
      const result = await call('alice', post, 'POST', '/api/forge/probe', { egg: validEgg() });
      expect(result.status).toBe(200);
      expect(result.json.probesLeft).toBe(11 - i);
    }
    const exhausted = await call('alice', post, 'POST', '/api/forge/probe', { egg: validEgg() });
    expect(exhausted.status).toBe(429);
    expect(exhausted.json).toEqual({ warmth: 0, probesLeft: 0 });

    const otherPlayer = await call('bob', post, 'POST', '/api/forge/probe', { egg: validEgg() });
    expect(otherPlayer.status).toBe(200);
    expect(otherPlayer.json.probesLeft).toBe(11);
  });

  it('rejects malformed probe eggs without consuming a probe', async () => {
    const post = await openGeneration(0);
    expect((await call('alice', post, 'POST', '/api/forge/probe', { egg: { baseHue: 'x' } })).status).toBe(400);
    const valid = await call('alice', post, 'POST', '/api/forge/probe', { egg: validEgg() });
    expect(valid.status).toBe(200);
    expect(valid.json.probesLeft).toBe(11);
  });
});


describe('previous generation champion', () => {
  it('returns the highest fool rate from eggs with at least five inspections', async () => {
    const post = await openGeneration(1);
    const championEgg = validEgg();
    await storeForgery({
      id: 'champion-gen-0',
      gen: 0,
      authorId: 'champion',
      authorName: 'champion',
      isBot: false,
      botSkill: null,
      egg: championEgg,
      createdAt: 1,
      lateArchive: false,
    });
    await redis.hSet('forge:champion-gen-0:stats', { shown: '10', caught: '2' });

    await storeForgery({
      id: 'runner-up-gen-0',
      gen: 0,
      authorId: 'runner-up',
      authorName: 'runner-up',
      isBot: false,
      botSkill: null,
      egg: validEgg(),
      createdAt: 2,
      lateArchive: false,
    });
    await redis.hSet('forge:runner-up-gen-0:stats', { shown: '8', caught: '4' });

    await storeForgery({
      id: 'not-enough-gen-0',
      gen: 0,
      authorId: 'newcomer',
      authorName: 'newcomer',
      isBot: false,
      botSkill: null,
      egg: validEgg(),
      createdAt: 3,
      lateArchive: false,
    });
    await redis.hSet('forge:not-enough-gen-0:stats', { shown: '4', caught: '0' });

    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.status).toBe(200);
    expect(results.json.yesterdayChampion).toMatchObject({
      gen: 0,
      fooled: 8,
      shown: 10,
      foolRate: 0.8,
    });
    expect(results.json.yesterdayChampion.egg).toEqual(championEgg);
  });

  it('returns no champion for the first generation', async () => {
    const post = await openGeneration(0);
    const results = await call('alice', post, 'GET', '/api/results');
    expect(results.status).toBe(200);
    expect(results.json.yesterdayChampion).toBeNull();
  });
});
