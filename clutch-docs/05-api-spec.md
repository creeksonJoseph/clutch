# 05 - API spec

All client calls are `fetch` to a relative path (for example `fetch('/api/init')`). Devvit routes them to the server. Put all shared request and response types in `src/shared/types.ts` and import them on both sides.

## Common types

```ts
export type ErrorResponse = { status: 'error'; message: string };

export type Progress = {
  judged: number;         // generation-wide total
  caught: number;         // generation-wide total
  forged: boolean;        // whether the player has laid an egg in this generation
  nextNest: number | null; // next nest in the current brood, null when ready to forge
  cycle: number;          // zero-based brood cycle
  cycleJudged: number;    // 0..3 investigations in the current brood
};

export type MyEgg = {
  id: string;
  egg: Egg;
  shown: number;          // how many judges inspected this egg
  fooled: number;         // how many were fooled
  createdAt: number;
};

export type HistoryItem = {
  gen: number;
  catchRate: number;      // 0..1
  note: string;
  simulated: boolean;
};

export type Tier = 'Hatchling' | 'Nestling' | 'Drongo' | 'Cuckoo Finch' | 'Master Mimic';
```

## GET /api/init

Called when either view loads. Returns everything needed for the first paint.

```ts
export type InitResponse = {
  gen: number;                 // generation of THIS post
  currentGen: number;          // generation of today
  archive: boolean;            // gen < currentGen
  loggedIn: boolean;
  username: string | null;
  clutch: Egg[];               // the 4 host eggs for this generation
  previousClutch: Egg[];       // previous generation's genuine clutch, empty for generation 0
  evolutionChanges: { id: string; label: string; description: string; strength: number }[];
  note: string;                // evolution note for this generation
  progress: Progress;
  myEgg: MyEgg | null;
  streak: number;
  tier: Tier;
  history: HistoryItem[];      // up to the last 8 closed generations, oldest first
  subreddit: string;           // context.subredditName, for the join button
  postUrl: string;             // permalink for the comments button
};
```

Steps: read `context.postId` (400 if missing), `gen = post:{pid}:gen` (if missing, assign `currentGen`; this handles posts created by the template's default install), `getOrCreateSignature(gen)`, then assemble. If `context.userId` is missing return `loggedIn: false`, empty progress, and `myEgg: null`.

`postUrl`: try `reddit.getPostById(postId)` and use its `permalink` joined with `https://www.reddit.com`; if that fails use `https://www.reddit.com/comments/${postId.replace('t3_', '')}`. Verify the call name in the types.

## GET /api/round

Starts (or resumes) the next nest.

```ts
export type RoundResponse = {
  roundId: string;
  nest: number;                // 1..3 within the current brood
  eggs: Egg[];                 // exactly 5, shuffled
};
```

Steps:
1. 401 if no user. Read the current brood state. If three investigations are complete and no egg has been laid for that brood, return 409 with `Lay your egg to start the next brood`.
2. If `gen:{gen}:u:{uid}:open` holds an unanswered round, rebuild and return the same round so refresh never skips or changes a nest.
3. Otherwise select an unseen forgery that is not owned by this player. If the pool is exhausted, add a batch of 12 fresh wild-cuckoo eggs and select again.
4. Generate the round, insert one forgery among four genuine host eggs, and save the answer server-side. `nest` is 1..3 within the current brood.
5. Return only `roundId`, `nest`, and `eggs`. Never return `correctIndex` or the forgery ID.

## POST /api/judge

```ts
export type JudgeRequest = { roundId: string; pick: number };   // pick 0..4

export type JudgeResponse = {
  correctIndex: number;
  caught: boolean;
  tell: { trait: TraitId; text: string } | null;   // the biggest giveaway of this forgery
  forger: { name: string | null; isBot: boolean; familiar?: boolean }; // familiar is true after a previous encounter with this named rival
  challengeResult?: { success: boolean; rivalName: string };
  forgeryStats: { shown: number; caught: number }; // after this judgment
  progress: Progress;
};
```

Validation: `roundId` is a string of 6 to 24 letters or digits; `pick` is an integer 0..4; the round exists, belongs to this user and generation, and is not answered. Each forgery can only be inspected once by a given player in a generation, and a player's own eggs are never eligible. Errors: 400 bad input, 404 unknown round, 403 round of another user, 409 already answered.

`tell`: compute `extractTraits(forgery.egg)`, then for each trait `z = zScore(trait, value, sig.ref[trait])`; pick the trait with the largest `z`. If the largest `z < 1.2`, return `null` (the forgery was good, no hint). The text comes from `copy.tellText(trait, direction)` where direction is `'higher'` if the value is above `ref.mean` and `'lower'` otherwise. See the phrase table in `07-ui-spec.md`.

## POST /api/forge

```ts
export type ForgeRequest = { egg: unknown };
export type ForgeResponse = {
  myEgg: MyEgg;
  progress: Progress;
  streak: number;
  tier: Tier;
};
```

Steps:
1. 401 if no user. Require three investigations in the current brood; otherwise return 409 `Investigate three nests before laying an egg`.
2. Validate the egg; invalid data returns 400.
3. Use a per-brood atomic forge flag so a retry cannot lay two eggs for the same brood.
4. Assign a unique forgery ID. Keep the legacy `h-{gen}-{uid}` ID for a player's first egg when available; later eggs use a sequence suffix. Index every egg in `forgeIds` and update the latest-egg pointer.
5. Store the egg and its own inspection stats, advance the player to a fresh brood, and update the daily streak only once per generation.
6. Return the new egg and progress for the next brood.

## GET /api/results

Used by the result card and polled every 20 seconds while it is open.

```ts
export type ResultsResponse = {
  myEgg: MyEgg | null;          // latest forgery
  myEggs: MyEgg[];              // up to six newest eggs with individual stats
  progress: Progress;
  streak: number;
  tier: Tier;
  generation: { forgeries: number; judgments: number; catchRate: number };  // live numbers for this gen
  board: { name: string; foolRate: number; shown: number }[];               // Hall of Forgers, max 5, humans only
  botBoard?: { id: string; name: string; title: string; style: string; foolRate: number; shown: number; isBot: true }[];
  rivalRecords?: { id: string; name: string; title: string; style: string; encounters: number; caught: number; fooled: number; lastEncounter: number }[];
  challengeWins?: number;
  masteryStats?: { judged: number; caught: number; mineShown: number; mineFooled: number };
};
```

`board`: read all human forgery IDs from `gen:{gen}:humans`, aggregate shown/caught counts by author ID across all their eggs, apply the five-inspection threshold to the aggregate, sort by fool rate, and return at most five players. A player appears once even when they have multiple eggs.

`botBoard`: aggregate inspection stats across all eggs belonging to each named rival personality. Return one entry per character, including their title and actual judging/forging style. `rivalRecords` contains only named rivals this player has actually encountered, with their personal encounter, caught, and fooled counts. A judge response marks `forger.familiar` when the player has encountered that rival before. The first eligible nest per generation can include a `Rival Spotlight` challenge. Its result is returned in `challengeResult`, and successful challenges increment `challengeWins`.

## Internal routes (called by Reddit, always POST)

| Route | When | What it does |
|---|---|---|
| `/internal/triggers/on-app-install` | app installed in a subreddit | ensure generation exists, seed bots, create the first post |
| `/internal/scheduler/daily-cycle` | cron 00:01 UTC | close yesterday, evolve, seed bots, create today's post |
| `/internal/menu/post-create` | moderator menu | create a post for the current generation (idempotent per day: if `latestPostId:{gen}` exists, create anyway but warn in the toast) |
| `/internal/menu/fast-forward` | moderator menu | run `simulateSeason(5)` then create a post |

Menu responses: copy the shape the template's menu route already uses (a toast message plus an optional navigate-to). Do not invent the shape.

## Post creation (`post.ts`)

```ts
export async function createPost(gen: number): Promise<{ id: string }>
```
1. `reddit.submitCustomPost({ title })` with title `Clutch #${gen + 1}: spot the cuckoo's fake`. The template's menu code shows the exact call.
2. `set post:{pid}:gen = gen`.
3. Stickied comment: `post.addComment({ text })` then distinguish and sticky it, with text: `Generation ${gen + 1} is open. What gave the fakes away today? Share your tells below.` Wrap in try/catch; failure must not break post creation. Verify method names in the `@devvit/reddit` types.

## Flair (stretch, only after everything else works)

After `completeDay`, if the tier changed, try `reddit.setUserFlair` (verify the call and the permissions needed) with the tier name as the flair text. Wrap in try/catch and never fail the request because of it.

## Security checklist

- Every route reads user identity only from `context.userId`, never from the body.
- Body sizes: reject bodies above 8 KB.
- Rate limiting is not needed, the atomic flags already cap actions per player per generation.
- No endpoint returns forge ids, author ids, or `correctIndex` before the matching judgment is recorded.
