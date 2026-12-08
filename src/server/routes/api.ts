import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  RoundResponse,
  JudgeRequest,
  JudgeResponse,
  ForgeRequest,
  ForgeResponse,
  ResultsResponse,
  Progress,
  Tier,
} from '../../shared/types';
import { getOrCreateSignature } from '../core/generation';
import { getBotRivals, getHallOfForgers, getPlayerRivalRecords, getPreviousGenerationChampion, pickForgery, pickSpotlightForgery, storeForgery } from '../core/forgeries';
import { seedBots, replenishBotPool } from '../core/bots';
import { getBotInspectionLog, processDueBotInspections, processBotInspectionsForForge } from '../core/botInspector';
import { recordJudgment } from '../core/rounds';
import { completeDay, getBroodState, advanceBrood } from '../core/profile';
import { validateEgg, type Egg } from '../../shared/genome';
import { hostClutch, hostEgg, type Signature } from '../../shared/signature';
import { mulberry32, hashString } from '../../shared/rng';
import { extractTraits, zScore, TRAITS, type TraitId } from '../../shared/traits';
import { tellText, computeTier } from '../../shared/copy';
import { BOT_PERSONALITIES, BOT_PERSONALITY_BY_ID } from '../../shared/bots';
import { compareSignatures } from '../../shared/evolution';
import {
  botStatsKey,
  userProfileKey,
  forgeKey,
  genSeededKey,
  genUserForgeIdKey,
  genUserForgeCountKey,
  genUserForgeIdsKey,
  genUserCycleForgeFlagKey,
  genUserRivalsKey,
  genUserRivalStatsKey,
  genUserSpotlightKey,
  genUserCaughtKey,
} from '../core/keys';

type ErrorBody = { status: 'error'; message: string };

// One source of truth for "which generation is this post". Every route must use it.
// An unbound post (created before binding existed) is pinned to the latest generation
// once, so it never drifts when later generations are created.
async function resolvePostGen(postId: string): Promise<number> {
  const raw = await redis.get(`post:${postId}:gen`);
  if (raw) return parseInt(raw, 10);
  const latestRaw = await redis.get('latest:gen');
  const latest = latestRaw ? parseInt(latestRaw, 10) : 0;
  await redis.set(`post:${postId}:gen`, String(latest));
  return latest;
}

function errResp(message: string): ErrorBody {
  return { status: 'error', message };
}

async function ensureBotsSeeded(gen: number): Promise<void> {
  const seeded = await redis.get(genSeededKey(gen));
  if (seeded !== '1') {
    await seedBots(gen, storeForgery);
  }
}

async function readOpenRound(
  gen: number,
  userId: string,
  sig: Signature
): Promise<RoundResponse | null> {
  const openRaw = await redis.get(`gen:${gen}:u:${userId}:open`);
  if (!openRaw) return null;

  const roundRaw = await redis.get(`round:${openRaw}`);
  if (!roundRaw) return null;

  const round = JSON.parse(roundRaw) as { forgeId: string; correctIndex: number; n: number; challenge?: RoundResponse['challenge'] };
  const answeredRaw = await redis.get(`round:${openRaw}:answered`);
  if (answeredRaw && parseInt(answeredRaw, 10) === 1) return null;

  const forgeJson = await redis.get(forgeKey(round.forgeId));
  if (!forgeJson) return null;

  const forged = JSON.parse(forgeJson) as { egg?: Egg };
  if (!forged.egg) return null;

  const eggs = [0, 1, 2, 3].map((i) => hostEgg(sig, hashString(`${openRaw}:h:${i}`)));
  eggs.splice(round.correctIndex, 0, forged.egg);
  return {
    roundId: openRaw,
    nest: round.n,
    eggs,
    challenge: round.challenge,
  };
}

function profileTier(profile: Record<string, string>): Tier {
  const days = parseInt(profile.days ?? '0', 10);
  const judged = parseInt(profile.judged ?? '0', 10);
  const caught = parseInt(profile.caught ?? '0', 10);
  const mineShown = parseInt(profile.mineShown ?? '0', 10);
  const mineFooled = parseInt(profile.mineFooled ?? '0', 10);

  return computeTier(
    days,
    judged > 0 ? caught / judged : 0.5,
    mineShown > 0 ? mineFooled / mineShown : 0.5
  );
}

async function syncTierFlairIfChanged(
  userId: string,
  previousTier: Tier,
  username?: string | null
): Promise<void> {
  try {
    const profile = await redis.hGetAll(userProfileKey(userId));
    const nextTier = profileTier(profile);
    const subredditName = context.subredditName;
    if (nextTier === previousTier || !subredditName) return;

    const targetUsername = username === undefined
      ? await reddit.getCurrentUsername()
      : username;
    if (!targetUsername) return;

    await reddit.setUserFlair({
      subredditName,
      username: targetUsername,
      text: nextTier,
    });
  } catch {
    // Flair updates are best-effort and must not interrupt gameplay.
  }
}

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId, userId, subredditName } = context;

  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required but missing from context'), 400);
  }

  try {
    const currentGenRaw = await redis.get('latest:gen');
    const currentGen = currentGenRaw ? parseInt(currentGenRaw, 10) : 0;
    const gen = await resolvePostGen(postId);

    const sig = await getOrCreateSignature(gen);
    const clutch = hostClutch(sig);
    const previousSig = gen > 0 ? await getOrCreateSignature(gen - 1) : null;
    const previousClutch = previousSig ? hostClutch(previousSig) : [];
    const evolutionChanges = previousSig ? compareSignatures(previousSig, sig) : [];

    const loggedIn = !!userId;
    let progress: Progress = { judged: 0, caught: 0, forged: false, nextNest: 1, cycle: 0, cycleJudged: 0 };
    let myEgg: InitResponse['myEgg'] = null;
    let streak = 0;
    let tier: Tier = 'Hatchling';

    if (loggedIn && userId) {
      const judgedRaw = await redis.get(`gen:${gen}:u:${userId}:judged`);
      const caughtRaw = await redis.get(`gen:${gen}:u:${userId}:caught`);
      const forgeIdRaw = await redis.get(`gen:${gen}:u:${userId}:forgeId`);
      const judged = judgedRaw ? parseInt(judgedRaw, 10) : 0;
      const caught = caughtRaw ? parseInt(caughtRaw, 10) : 0;
      const forged = !!forgeIdRaw;
      const brood = await getBroodState(gen, userId);
      progress = {
        judged,
        caught,
        forged,
        nextNest: brood.cycleJudged >= 3 ? null : brood.cycleJudged + 1,
        cycle: brood.cycle,
        cycleJudged: brood.cycleJudged,
      };

      const profile = await redis.hGetAll(userProfileKey(userId));
      streak = parseInt(profile.streak ?? '0', 10);
      tier = profileTier(profile);

      if (forgeIdRaw) {
        const stats = await redis.hGetAll(`forge:${forgeIdRaw}:stats`);
        const eggRaw = await redis.get(`forge:${forgeIdRaw}`);
        const parsed = eggRaw ? (JSON.parse(eggRaw) as { egg?: unknown }) : null;
        if (parsed?.egg) {
          const shown = parseInt(stats.shown ?? '0', 10);
          const caughtCount = parseInt(stats.caught ?? '0', 10);
          myEgg = {
            id: forgeIdRaw,
            egg: parsed.egg,
            shown,
            fooled: Math.max(0, shown - caughtCount),
            createdAt: typeof (parsed as { createdAt?: unknown }).createdAt === 'number'
              ? (parsed as { createdAt: number }).createdAt
              : undefined,
          };
        }
      }
    }

    let postUrl = `https://www.reddit.com/comments/${postId.replace('t3_', '')}`;
    try {
      const post = await reddit.getPostById(postId);
      postUrl = `https://www.reddit.com${post.permalink}`;
    } catch {
      // ignore
    }

    const historyRaw = await redis.get('latest:gen');
    const history: { gen: number; catchRate: number; note: string; simulated: boolean }[] = [];
    if (historyRaw) {
      const latest = parseInt(historyRaw, 10);
      for (let g = Math.max(0, latest - 7); g <= latest; g++) {
        const summaryRaw = await redis.get(`gen:${g}:summary`);
        if (summaryRaw) {
          const summary = JSON.parse(summaryRaw);
          history.push({
            gen: summary.gen,
            catchRate: summary.catchRate,
            note: summary.note,
            simulated: summary.simulated,
          });
        }
      }
    }

    const response: InitResponse = {
      gen,
      currentGen,
      archive: gen < currentGen,
      loggedIn,
      username: loggedIn ? (await reddit.getCurrentUsername()) ?? null : null,
      clutch,
      previousClutch,
      evolutionChanges,
      note: sig.note,
      progress,
      myEgg,
      streak,
      tier,
      history,
      subreddit: subredditName,
      postUrl,
    };

    return c.json<InitResponse>(response, 200);
  } catch (err) {
    console.error(`API Init Error for post ${postId}:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Unknown error during initialization'),
      400
    );
  }
});

api.get('/round', async (c) => {
  const { postId, userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }

  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required'), 400);
  }

  try {
    const gen = await resolvePostGen(postId);

    const brood = await getBroodState(gen, userId);
    const sig = await getOrCreateSignature(gen);
    const existingRound = await readOpenRound(gen, userId, sig);
    if (existingRound) {
      return c.json<RoundResponse>(existingRound, 200);
    }

    if (brood.cycleJudged >= 3) {
      return c.json<ErrorBody>(errResp('Lay your egg to start the next brood'), 409);
    }

    const lockKey = `gen:${gen}:u:${userId}:roundlock`;
    const wonLock = (await redis.incrBy(lockKey, 1)) === 1;
    if (!wonLock) {
      for (let i = 0; i < 6; i++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        const racedRound = await readOpenRound(gen, userId, sig);
        if (racedRound) {
          return c.json<RoundResponse>(racedRound, 200);
        }
      }
      const postWaitBrood = await getBroodState(gen, userId);
      if (postWaitBrood.cycleJudged >= 3) {
        return c.json<ErrorBody>(errResp('Lay your egg to start the next brood'), 409);
      }
    }

    try {
      if (wonLock) {
        await redis.expire(lockKey, 5);
      }

      const rechecked = await readOpenRound(gen, userId, sig);
      if (rechecked) {
        return c.json<RoundResponse>(rechecked, 200);
      }

      await ensureBotsSeeded(gen);

      const nestNo = brood.cycleJudged + 1;
      const currentGenRaw = await redis.get('latest:gen');
      const currentGen = currentGenRaw ? parseInt(currentGenRaw, 10) : gen;
      const archive = gen < currentGen;
      const spotlightKey = genUserSpotlightKey(gen, userId);
      const spotlightAlreadyPlayed = !!(await redis.get(spotlightKey));
      let challenge: RoundResponse['challenge'];
      let forgeRecord = null as Awaited<ReturnType<typeof pickForgery>>;

      if (!archive && nestNo === 1 && !spotlightAlreadyPlayed) {
        const spotlightRival = BOT_PERSONALITIES[gen % BOT_PERSONALITIES.length]!;
        const spotlightEgg = await pickSpotlightForgery(gen, userId, spotlightRival.id);
        if (spotlightEgg) {
          forgeRecord = spotlightEgg;
          challenge = {
            id: 'rival-spotlight',
            rivalId: spotlightRival.id,
            rivalName: spotlightRival.name,
            title: 'Rival Spotlight',
            prompt: `${spotlightRival.name}'s fake is in this nest. Catch it.`,
          };
        }
      }

      if (!forgeRecord) forgeRecord = await pickForgery(gen, userId, nestNo);
      if (!forgeRecord) {
        await replenishBotPool(gen, sig, storeForgery);
        forgeRecord = await pickForgery(gen, userId, nestNo);
      }
      if (!forgeRecord) {
        return c.json<ErrorBody>(errResp('The flock is resting. Try again in a moment.'), 503);
      }

      const roundId = Math.random().toString(36).slice(2, 14);
      const correctIndex = Math.floor(mulberry32(hashString(roundId))() * 5);

      const hostEggs = [0, 1, 2, 3].map((i) => hostEgg(sig, hashString(`${roundId}:h:${i}`)));
      const eggs = [...hostEggs];
      eggs.splice(correctIndex, 0, forgeRecord.egg as Egg);

      await redis.set(`round:${roundId}`, JSON.stringify({
        gen, uid: userId, forgeId: forgeRecord.id, correctIndex, n: nestNo, challenge,
      }));
      if (challenge) await redis.set(spotlightKey, '1');
      await redis.expire(`round:${roundId}`, 3 * 24 * 60 * 60);
      await redis.set(`gen:${gen}:u:${userId}:open`, roundId);

      return c.json<RoundResponse>({
        roundId,
        nest: nestNo,
        eggs,
        challenge,
      }, 200);
    } finally {
      if (wonLock) {
        await redis.del(lockKey);
      }
    }
  } catch (err) {
    console.error(`API Round Error:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Unknown error during round'),
      400
    );
  }
});

api.post('/judge', async (c) => {
  const { postId, userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }

  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required'), 400);
  }

  try {
    const body = await c.req.json<JudgeRequest>();
    const { roundId, pick } = body;

    if (!roundId || typeof roundId !== 'string' || roundId.length < 6 || roundId.length > 24 || !/^[a-zA-Z0-9]+$/.test(roundId)) {
      return c.json<ErrorBody>(errResp('Bad input'), 400);
    }
    if (!Number.isInteger(pick) || pick < 0 || pick > 4) {
      return c.json<ErrorBody>(errResp('Bad input'), 400);
    }

    const roundRaw = await redis.get(`round:${roundId}`);
    if (!roundRaw) {
      return c.json<ErrorBody>(errResp('Unknown round'), 404);
    }

    const round = JSON.parse(roundRaw);
    if (round.uid !== userId) {
      return c.json<ErrorBody>(errResp('Round of another user'), 403);
    }

    const answeredRaw = await redis.get(`round:${roundId}:answered`);
    if (answeredRaw && parseInt(answeredRaw, 10) === 1) {
      return c.json<ErrorBody>(errResp('Already answered'), 409);
    }

    const gen = typeof round.gen === 'number' ? round.gen : await resolvePostGen(postId);

    const sig = await getOrCreateSignature(gen);
    const forgeRecordRaw = await redis.get(`forge:${round.forgeId}`);
    if (!forgeRecordRaw) {
      return c.json<ErrorBody>(errResp('Forgery not found'), 404);
    }
    const forgeRecord = JSON.parse(forgeRecordRaw);
    if (!forgeRecord.isBot && forgeRecord.authorId === userId) {
      return c.json<ErrorBody>(errResp('You cannot inspect your own egg'), 409);
    }
    if (!forgeRecord.egg) {
      return c.json<ErrorBody>(errResp('Forgery data missing'), 404);
    }

    const caught = pick === round.correctIndex;
    const previousJudgeTier = profileTier(await redis.hGetAll(userProfileKey(userId)));
    const authorId = typeof forgeRecord.authorId === 'string' ? forgeRecord.authorId : null;
    const isHumanAuthor = !!authorId && !forgeRecord.isBot;
    const knownRivals = forgeRecord.isBot && authorId && BOT_PERSONALITY_BY_ID[authorId]
      ? await redis.hGetAll(genUserRivalsKey(gen, userId))
      : {};
    const familiarRival = !!(authorId && knownRivals[authorId]);
    const previousAuthorTier = isHumanAuthor
      ? profileTier(await redis.hGetAll(userProfileKey(authorId)))
      : null;

    const { progress, forgeryStats } = await recordJudgment(
      gen, userId, roundId, pick, round.correctIndex, round.forgeId,
      isHumanAuthor, authorId, !caught
    );

    if (forgeRecord.isBot && authorId && BOT_PERSONALITY_BY_ID[authorId]) {
      const rivalStatsKey = genUserRivalStatsKey(gen, userId, authorId);
      await redis.hIncrBy(rivalStatsKey, 'encounters', 1);
      await redis.hIncrBy(rivalStatsKey, caught ? 'caught' : 'fooled', 1);
      await redis.hSet(genUserRivalsKey(gen, userId), { [authorId]: String(Date.now()) });
      await redis.hIncrBy(botStatsKey(authorId), 'shown', 1);
      if (!caught) {
        await redis.hIncrBy(botStatsKey(authorId), 'fooled', 1);
      }
    }

    await syncTierFlairIfChanged(userId, previousJudgeTier);
    if (isHumanAuthor && authorId && previousAuthorTier) {
      await syncTierFlairIfChanged(
        authorId,
        previousAuthorTier,
        typeof forgeRecord.authorName === 'string' ? forgeRecord.authorName : null
      );
    }

    let tell: { trait: TraitId; text: string } | null = null;
    const eggTraits = extractTraits(forgeRecord.egg as { baseHue: number; baseSat: number; baseLight: number; speckleDensity: number; speckleSize: number; speckleDark: number; speckleSeed: number; ringStrength: number; scrawls: [number, number][][] });
    let bestZ = 0;
    let bestTrait: TraitId | null = null;
    let bestDirection: 'higher' | 'lower' = 'lower';

    for (const def of TRAITS) {
      const z = zScore(def.id, eggTraits[def.id], sig.ref[def.id]);
      if (z > bestZ) {
        bestZ = z;
        bestTrait = def.id;
        bestDirection = eggTraits[def.id] > sig.ref[def.id].mean ? 'higher' : 'lower';
      }
    }

    if (bestZ >= 1.2 && bestTrait) {
      tell = { trait: bestTrait, text: tellText(bestTrait, bestDirection) };
    }

    const challengeSuccess = !!round.challenge
      && caught
      && forgeRecord.authorId === round.challenge.rivalId;
    if (challengeSuccess) {
      await redis.hIncrBy(userProfileKey(userId), 'challengeWins', 1);
    }

    const response: JudgeResponse = {
      correctIndex: round.correctIndex,
      caught,
      tell,
      challengeResult: round.challenge
        ? { success: challengeSuccess, rivalName: round.challenge.rivalName }
        : undefined,
      forger: {
        name: forgeRecord.authorName,
        isBot: forgeRecord.isBot,
        familiar: familiarRival,
        rivalId: forgeRecord.isBot && authorId && BOT_PERSONALITY_BY_ID[authorId] ? authorId : null,
      },
      forgeryStats,
      progress,
    };

    return c.json<JudgeResponse>(response, 200);
  } catch (err) {
    console.error(`API Judge Error:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Unknown error during judge'),
      400
    );
  }
});

api.post('/forge/probe', async (c) => {
  const { postId, userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }
  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required'), 400);
  }

  try {
    const gen = await resolvePostGen(postId);
    const body = await c.req.json<{ egg: unknown }>();
    const egg = validateEgg(body.egg);
    if (!egg) {
      return c.json<ErrorBody>(errResp('That egg does not look right'), 400);
    }

    const counterKey = `gen:${gen}:u:${userId}:forgeProbes`;
    const count = await redis.incrBy(counterKey, 1);
    if (count > 12) {
      return c.json({ warmth: 0, probesLeft: 0 }, 429);
    }

    const sig = await getOrCreateSignature(gen);
    const values = extractTraits(egg);
    const scoredTraits = TRAITS.map((trait) => ({
      id: trait.id,
      score: zScore(trait.id, values[trait.id], sig.ref[trait.id]),
      higher: values[trait.id] > sig.ref[trait.id].mean,
    })).sort((a, b) => b.score - a.score);
    const meanZ = scoredTraits.reduce((sum, trait) => sum + trait.score, 0) / TRAITS.length;
    const warmth = (meanZ < 0.8 ? 4 : meanZ < 1.2 ? 3 : meanZ < 1.8 ? 2 : meanZ < 2.6 ? 1 : 0) as 0 | 1 | 2 | 3 | 4;
    const biggestMismatch = scoredTraits[0]!;
    const hintCopy: Record<TraitId, [string, string]> = {
      baseHue: ['Your shell color is shifted too far one way.', 'Your shell color is shifted too far the other way.'],
      baseSat: ['Your color is too rich.', 'Your color is too muted.'],
      baseLight: ['Your egg is too bright.', 'Your egg is too dark.'],
      speckleDensity: ['There are too many speckles.', 'There are too few speckles.'],
      speckleSize: ['Your speckles are too large.', 'Your speckles are too small.'],
      speckleDark: ['Your speckles are too dark.', 'Your speckles are too faint.'],
      ringStrength: ['Your rings are too strong.', 'Your rings are too faint.'],
      scrawlCount: ['There are too many scrawls.', 'There are too few scrawls.'],
      scrawlLength: ['Your scrawls are too long.', 'Your scrawls are too short.'],
      scrawlWobble: ['Your scrawls are too wavy.', 'Your scrawls are too straight.'],
    };
    const hint = hintCopy[biggestMismatch.id][biggestMismatch.higher ? 0 : 1];

    return c.json({ warmth, probesLeft: Math.max(0, 12 - count), hint }, 200);
  } catch (err) {
    console.error('API Forge Probe Error:', err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Probe failed'),
      400
    );
  }
});

api.post('/forge', async (c) => {
  const { postId, userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }

  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required'), 400);
  }

  try {
    const gen = await resolvePostGen(postId);

    const brood = await getBroodState(gen, userId);
    const judgedRaw = await redis.get(`gen:${gen}:u:${userId}:judged`);
    const judged = judgedRaw ? parseInt(judgedRaw, 10) : 0;

    if (brood.cycleJudged < 3) {
      return c.json<ErrorBody>(errResp('Investigate three nests before laying an egg'), 409);
    }

    const body = await c.req.json<ForgeRequest>();
    const egg = validateEgg(body.egg);
    if (!egg) {
      return c.json<ErrorBody>(errResp('That egg does not look right'), 400);
    }

    const wonRace = (await redis.incrBy(genUserCycleForgeFlagKey(gen, userId, brood.cycle), 1)) === 1;
    if (!wonRace) {
      return c.json<ErrorBody>(errResp('You have already laid an egg for this brood'), 409);
    }

    const currentGenRaw = await redis.get('latest:gen');
    const currentGen = currentGenRaw ? parseInt(currentGenRaw, 10) : 0;
    const archive = gen < currentGen;
    const previousTier = profileTier(await redis.hGetAll(userProfileKey(userId)));

    let authorName: string | null = null;
    try {
      authorName = (await reddit.getCurrentUsername()) ?? null;
    } catch {
      // The forgery can still be stored if username lookup fails.
    }

    const forgeCount = await redis.incrBy(genUserForgeCountKey(gen, userId), 1);
    const legacyId = `h-${gen}-${userId}`;
    const legacyExists = !!(await redis.get(forgeKey(legacyId)));
    const sequence = forgeCount + (legacyExists ? 1 : 0);
    const forgeId = forgeCount === 1 && !legacyExists ? legacyId : `${legacyId}-${sequence}`;
    const record = {
      id: forgeId,
      gen,
      authorId: userId,
      authorName,
      isBot: false,
      botSkill: null,
      egg,
      createdAt: Date.now(),
      lateArchive: archive,
    };

    const previousForgeId = await redis.get(genUserForgeIdKey(gen, userId));
    if (previousForgeId) {
      await redis.hSet(genUserForgeIdsKey(gen, userId), { [previousForgeId]: '0' });
    }
    await storeForgery(record);
    const inspectionSignature = await getOrCreateSignature(gen);
    const botInspections = await processBotInspectionsForForge(
      forgeId, gen, inspectionSignature, record.createdAt + 180_000
    );
    await redis.hSet(genUserForgeIdsKey(gen, userId), { [forgeId]: String(sequence) });
    await redis.set(genUserForgeIdKey(gen, userId), forgeId);
    const nextBrood = await advanceBrood(gen, userId);

    const { streak } = await completeDay(userId, gen, archive);
    await syncTierFlairIfChanged(userId, previousTier);

    const profile = await redis.hGetAll(userProfileKey(userId));
    const tier = profileTier(profile);
    const caughtRaw = await redis.get(genUserCaughtKey(gen, userId));
    const caught = caughtRaw ? parseInt(caughtRaw, 10) : 0;

    const myEgg = {
      id: forgeId,
      egg,
      shown: 0,
      fooled: 0,
      createdAt: record.createdAt,
    };

    const response: ForgeResponse = {
      myEgg,
      botInspections,
      progress: { judged, caught, forged: true, nextNest: 1, cycle: nextBrood.cycle, cycleJudged: 0 },
      streak,
      tier,
    };

    return c.json<ForgeResponse>(response, 200);
  } catch (err) {
    console.error(`API Forge Error:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Unknown error during forge'),
      400
    );
  }
});

api.get('/results', async (c) => {
  const { postId, userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }

  if (!postId) {
    return c.json<ErrorBody>(errResp('postId is required'), 400);
  }

  try {
    const gen = await resolvePostGen(postId);
    await processDueBotInspections(gen);

    const forgeIdRaw = await redis.get(genUserForgeIdKey(gen, userId));
    const ownedMap = await redis.hGetAll(genUserForgeIdsKey(gen, userId));
    const ownedIds = Object.keys(ownedMap);
    if (forgeIdRaw && !ownedIds.includes(forgeIdRaw)) ownedIds.push(forgeIdRaw);
    const orderedIds = ownedIds.sort((a, b) => {
      const aOrder = parseInt(ownedMap[a] ?? '0', 10);
      const bOrder = parseInt(ownedMap[b] ?? '0', 10);
      return bOrder - aOrder || b.localeCompare(a);
    });
    const myEggs = (await Promise.all(orderedIds.slice(0, 6).map(async (id) => {
      const [stats, eggRaw] = await Promise.all([
        redis.hGetAll(`forge:${id}:stats`),
        redis.get(forgeKey(id)),
      ]);
      const parsed = eggRaw ? (JSON.parse(eggRaw) as { egg?: unknown; createdAt?: number }) : null;
      if (!parsed?.egg) return null;
      const shown = parseInt(stats.shown ?? '0', 10);
      const caughtCount = parseInt(stats.caught ?? '0', 10);
      return {
        id,
        egg: parsed.egg,
        shown,
        fooled: Math.max(0, shown - caughtCount),
        createdAt: parsed.createdAt,
      };
    }))).filter((egg): egg is NonNullable<typeof egg> => egg !== null);
    const myEgg = myEggs[0] ?? null;

    const judgedRaw = await redis.get(`gen:${gen}:u:${userId}:judged`);
    const caughtRaw = await redis.get(`gen:${gen}:u:${userId}:caught`);
    const judged = judgedRaw ? parseInt(judgedRaw, 10) : 0;
    const caught = caughtRaw ? parseInt(caughtRaw, 10) : 0;
    const forged = !!forgeIdRaw;
    const brood = await getBroodState(gen, userId);

    const profile = await redis.hGetAll(userProfileKey(userId));
    const streak = parseInt(profile.streak ?? '0', 10);
    const tier = profileTier(profile);

    const genStatsRaw = await redis.get(`gen:${gen}:summary`);
    let generation = { forgeries: 0, judgments: 0, catchRate: 0 };
    if (genStatsRaw) {
      const genStats = JSON.parse(genStatsRaw);
      generation = {
        forgeries: genStats.forgeries,
        judgments: genStats.judgments,
        catchRate: genStats.catchRate,
      };
    }

    const [board, botBoard, botInspections, rivalRecords, yesterdayChampion] = await Promise.all([
      getHallOfForgers(gen),
      getBotRivals(gen),
      forgeIdRaw ? getBotInspectionLog(forgeIdRaw) : Promise.resolve([]),
      getPlayerRivalRecords(gen, userId),
      getPreviousGenerationChampion(gen - 1),
    ]);
    const response: ResultsResponse = {
      myEgg,
      myEggs,
      challengeWins: parseInt(profile.challengeWins ?? '0', 10),
      masteryStats: {
        judged: parseInt(profile.judged ?? '0', 10),
        caught: parseInt(profile.caught ?? '0', 10),
        mineShown: parseInt(profile.mineShown ?? '0', 10),
        mineFooled: parseInt(profile.mineFooled ?? '0', 10),
      },
      progress: { judged, caught, forged, nextNest: brood.cycleJudged >= 3 ? null : brood.cycleJudged + 1, cycle: brood.cycle, cycleJudged: brood.cycleJudged },
      streak,
      tier,
      generation,
      board,
      botInspections,
      botBoard,
      rivalRecords,
      yesterdayChampion,
    };

    return c.json<ResultsResponse>(response, 200);
  } catch (err) {
    console.error(`API Results Error:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Unknown error during results'),
      400
    );
  }
});

api.post('/subscribe', async (c) => {
  const { userId } = context;

  if (!userId) {
    return c.json<ErrorBody>(errResp('Not logged in'), 401);
  }

  try {
    await reddit.subscribeToCurrentSubreddit();
    await redis.hSet(`user:${userId}:profile`, { subPrompted: '1' });
    return c.json({ status: 'ok' }, 200);
  } catch (err) {
    console.error(`API Subscribe Error:`, err);
    return c.json<ErrorBody>(
      errResp(err instanceof Error ? err.message : 'Subscribe failed'),
      400
    );
  }
});