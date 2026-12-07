import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@devvit/web/server', async () => await import('../local/mocks/devvit-server'));

import { runAs, resetStore, redis } from '../local/mocks/devvit-server';
import { app } from '../local/app';
import { getOrCreateSignature } from '../src/server/core/generation';
import { botForgery, botJudgeWithPersonality, seedBots } from '../src/server/core/bots';
import { getBotRivals, getHallOfForgers, storeForgery } from '../src/server/core/forgeries';
import { processBotInspectionsForForge, processDueBotInspections } from '../src/server/core/botInspector';
import { createPost } from '../src/server/core/post';
import { hostEgg, startSignature } from '../src/shared/signature';
import { mulberry32, hashString } from '../src/shared/rng';
import {
  BOT_INSPECTION_DELAYS_MS,
  BOT_PERSONALITY_BY_ID,
  MAX_BOT_INSPECTIONS_PER_EGG,
} from '../src/shared/bots';
import {
  botStatsKey,
  forgeBotLockKey,
  forgeStatsKey,
  userProfileKey,
} from '../src/server/core/keys';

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

async function setupSoloPlayerWithForgedEgg(user = 'alice') {
  const sig = await getOrCreateSignature(0);
  await seedBots(0, storeForgery);
  const post = await runAs({ subredditName: 'clutch_test' }, () => createPost(0));

  for (let i = 0; i < 3; i++) {
    const round = await call(user, post.id, 'GET', '/api/round');
    expect(round.status).toBe(200);
    expect(round.json.eggs).toHaveLength(5);
    await call(user, post.id, 'POST', '/api/judge', { roundId: round.json.roundId, pick: 0 });
  }

  const egg = hostEgg(sig, 999);
  const forgeRes = await call(user, post.id, 'POST', '/api/forge', { egg });
  expect(forgeRes.status).toBe(200);

  return { sig, postId: post.id, forgeId: `h-0-${user}` };
}

beforeEach(() => resetStore());

describe('bot ecosystem acceptance criteria', () => {
  it('1. one human can lay an egg and receive staggered bot inspections', async () => {
    const { sig, postId, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    const now = Date.now();

    // Immediately at t=0: no bot inspection due yet (first delay is 3s)
    await processBotInspectionsForForge(forgeId, 0, sig, now);
    expect(JSON.parse((await redis.get(`forge:${forgeId}:botLog`)) ?? '[]')).toHaveLength(0);

    // After first delay (3s): 1 bot inspects
    await processBotInspectionsForForge(forgeId, 0, sig, now + BOT_INSPECTION_DELAYS_MS[0] + 100);
    const afterFirst = await call('alice', postId, 'GET', '/api/results');
    expect(afterFirst.status).toBe(200);
    expect(afterFirst.json.myEgg.shown).toBeGreaterThanOrEqual(1);
    expect(afterFirst.json.botInspections.length).toBeGreaterThanOrEqual(1);

    // After all delays: reaches MAX_BOT_INSPECTIONS_PER_EGG
    await processBotInspectionsForForge(forgeId, 0, sig, now + 500_000);
    const afterAll = await call('alice', postId, 'GET', '/api/results');
    expect(afterAll.json.myEgg.shown).toBe(MAX_BOT_INSPECTIONS_PER_EGG);
    expect(afterAll.json.botInspections).toHaveLength(MAX_BOT_INSPECTIONS_PER_EGG);
  });

  it('2. different bot personalities produce meaningfully different inspection decisions', () => {
    const sig = startSignature();
    const profPeck = BOT_PERSONALITY_BY_ID['bot-prof-peck']!;
    const blindBeak = BOT_PERSONALITY_BY_ID['bot-blind-beak']!;

    let peckCaught = 0;
    let blindCaught = 0;
    for (let i = 0; i < 200; i++) {
      const fake = botForgery(sig, 0.35, hashString(`diff:${i}`));
      const hosts = [0, 1, 2, 3].map((h) => hostEgg(sig, hashString(`diff:h:${i}:${h}`)));
      const nest = [...hosts];
      const correctIndex = i % 5;
      nest.splice(correctIndex, 0, fake.egg as typeof hosts[number]);

      const pPick = botJudgeWithPersonality(
        nest as unknown as Record<string, unknown>[],
        sig,
        profPeck,
        mulberry32(hashString(`p:${i}`))
      );
      const bPick = botJudgeWithPersonality(
        nest as unknown as Record<string, unknown>[],
        sig,
        blindBeak,
        mulberry32(hashString(`b:${i}`))
      );
      if (pPick === correctIndex) peckCaught += 1;
      if (bPick === correctIndex) blindCaught += 1;
    }

    expect(peckCaught).toBeGreaterThan(blindCaught + 20);
  });

  it('3 & 4. bot inspectors cannot inspect the same egg twice and respect inspection cap', async () => {
    const { sig, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    const farFuture = Date.now() + 1_000_000;

    await processBotInspectionsForForge(forgeId, 0, sig, farFuture);
    await processBotInspectionsForForge(forgeId, 0, sig, farFuture + 10_000);
    await processDueBotInspections(0, farFuture + 20_000);

    const stats = await redis.hGetAll(forgeStatsKey(forgeId));
    expect(parseInt(stats.shown ?? '0', 10)).toBe(MAX_BOT_INSPECTIONS_PER_EGG);

    const log = JSON.parse((await redis.get(`forge:${forgeId}:botLog`)) ?? '[]') as { botId: string }[];
    const uniqueBots = new Set(log.map((e) => e.botId));
    expect(log).toHaveLength(MAX_BOT_INSPECTIONS_PER_EGG);
    expect(uniqueBots.size).toBe(MAX_BOT_INSPECTIONS_PER_EGG);
  });

  it('5 & 6. bot eggs are available solo and bot histories persist across rounds', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);

    const peckStatsBefore = await redis.hGetAll(botStatsKey('bot-prof-peck'));
    expect(parseInt(peckStatsBefore.forged ?? '0', 10)).toBe(4);

    const { sig, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    await processBotInspectionsForForge(forgeId, 0, sig, Date.now() + 1_000_000);

    const log = JSON.parse((await redis.get(`forge:${forgeId}:botLog`)) ?? '[]') as { botId: string }[];
    const inspectedBy = log[0]!.botId;
    const botStatsAfter = await redis.hGetAll(botStatsKey(inspectedBy));
    expect(parseInt(botStatsAfter.judged ?? '0', 10)).toBeGreaterThanOrEqual(1);
  });

  it('7. bot activity never inflates human-only Hall of Forgers and botBoard is separate', async () => {
    await getOrCreateSignature(0);
    await seedBots(0, storeForgery);

    // Give a bot forgery 10 inspections
    await redis.hSet(forgeStatsKey('b-0-0'), { shown: '10', caught: '1' });
    await redis.hSet(forgeStatsKey('b-0-6'), { shown: '5', caught: '1' });

    const humanBoard = await getHallOfForgers(0);
    expect(humanBoard).toHaveLength(0);

    const botBoard = await getBotRivals(0);
    expect(botBoard.length).toBe(6);
    expect(botBoard.every((b) => b.isBot === true)).toBe(true);
    expect(botBoard.some((b) => b.name === 'Professor Peck' && b.shown === 15)).toBe(true);
  });

  it('8. progression and streaks follow rules without farming from bot inspections', async () => {
    const { sig, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    const before = await redis.hGetAll(userProfileKey('alice'));

    await processBotInspectionsForForge(forgeId, 0, sig, Date.now() + 1_000_000);
    await processBotInspectionsForForge(forgeId, 0, sig, Date.now() + 2_000_000);

    const after = await redis.hGetAll(userProfileKey('alice'));
    expect(after.judged).toBe(before.judged);
    expect(after.caught).toBe(before.caught);
    expect(after.streak).toBe(before.streak);
    expect(after.days).toBe(before.days);
    expect(parseInt(after.mineShown ?? '0', 10)).toBe(MAX_BOT_INSPECTIONS_PER_EGG);
  });

  it('9. interrupted or failed background jobs recover safely', async () => {
    const { sig, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    const now = Date.now();

    // Run first 2 staggered inspections
    await processBotInspectionsForForge(forgeId, 0, sig, now + BOT_INSPECTION_DELAYS_MS[1] + 50);
    const partialStats = await redis.hGetAll(forgeStatsKey(forgeId));
    expect(parseInt(partialStats.shown ?? '0', 10)).toBe(2);

    // Simulate stale lock cleared after expiry / recovery
    await redis.del(forgeBotLockKey(forgeId));

    // Scheduler endpoint resumes and completes remaining 3 without duplicating first 2
    await processBotInspectionsForForge(forgeId, 0, sig, now + 1_000_000);
    const finalStats = await redis.hGetAll(forgeStatsKey(forgeId));
    expect(parseInt(finalStats.shown ?? '0', 10)).toBe(MAX_BOT_INSPECTIONS_PER_EGG);
  });

  it('10. concurrent bot inspection runs cannot create duplicate inspections', async () => {
    const { sig, forgeId } = await setupSoloPlayerWithForgedEgg('alice');
    const farFuture = Date.now() + 1_000_000;

    await Promise.all([
      processBotInspectionsForForge(forgeId, 0, sig, farFuture),
      processBotInspectionsForForge(forgeId, 0, sig, farFuture),
      processDueBotInspections(0, farFuture),
    ]);

    const stats = await redis.hGetAll(forgeStatsKey(forgeId));
    expect(parseInt(stats.shown ?? '0', 10)).toBe(MAX_BOT_INSPECTIONS_PER_EGG);
  });
});
