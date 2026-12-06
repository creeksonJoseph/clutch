# 05 - API spec

All client calls are `fetch` to a relative path (for example `fetch('/api/init')`). Devvit routes them to the server. Put all shared request and response types in `src/shared/types.ts` and import them on both sides.

## Common types

```ts
export type ErrorResponse = { status: 'error'; message: string };

export type Progress = {
  judged: number;         // 0..3
  caught: number;         // 0..judged
  forged: boolean;
  nextNest: number | null; // 1..3, or null when all 3 are done
};

export type MyEgg = {
  egg: Egg;
  shown: number;          // how many judges inspected it
  fooled: number;         // how many were fooled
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
  nest: number;                // 1..3
  eggs: Egg[];                 // exactly 5, shuffled
};
```

Steps:
1. 401 if no user. 409 `All three nests are done` if `judged >= 3`.
2. If `gen:{gen}:u:{uid}:open` holds a roundId whose round is not yet answered, rebuild and return the same round (so a refresh never skips or changes a nest). To rebuild exactly, derive the 4 host eggs from `hashString(roundId + ':h' + i)` and the forgery from Redis.
3. Otherwise: `pickForgery` (see `04`), generate `roundId`, `correctIndex = Math.floor(rng() * 5)` where `rng = mulberry32(hashString(roundId))`, eggs = 4 host eggs with the forgery inserted at `correctIndex`. Host eggs: `hostEgg(sig, hashString(roundId + ':h' + i))` for `i` in 0..3, placed in the remaining slots in order.
4. Save the round JSON and set the open pointer. Return only `roundId`, `nest`, and `eggs`. Never return `correctIndex` or the forge id.

## POST /api/judge

```ts
export type JudgeRequest = { roundId: string; pick: number };   // pick 0..4

export type JudgeResponse = {
  correctIndex: number;
  caught: boolean;
  tell: { trait: TraitId; text: string } | null;   // the biggest giveaway of this forgery
  forger: { name: string | null; isBot: boolean }; // name is null for bots
  forgeryStats: { shown: number; caught: number }; // after this judgment
  progress: Progress;
};
```

Validation: `roundId` is a string of 6 to 24 letters or digits; `pick` is an integer 0..4; the round exists, belongs to this user and generation, and is not answered (use the atomic flag). Errors: 400 bad input, 404 unknown round, 403 round of another user, 409 already answered.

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
1. 401 if no user. 409 `Judge three nests first` if `judged < 3`.
2. `validateEgg(body.egg)`; null gives 400 `That egg does not look right`.
3. Atomic flag `gen:{gen}:u:{uid}:forgeflag`; if not first return 409 `You already laid an egg today`.
4. Build `ForgeRecord` (`id = h-{gen}-{uid}`, `lateArchive = archive`), `storeForgery`.
5. `completeDay(uid, gen, archive)`.
6. Return the response.

## GET /api/results

Used by the result card and polled every 20 seconds while it is open.

```ts
export type ResultsResponse = {
  myEgg: MyEgg | null;
  progress: Progress;
  streak: number;
  tier: Tier;
  generation: { forgeries: number; judgments: number; catchRate: number };  // live numbers for this gen
  board: { name: string; foolRate: number; shown: number }[];               // Hall of Forgers, max 5, humans only
};
```

`board`: read human forge ids from `gen:{gen}:humans`, fetch stats for up to 100, keep `shown >= 5`, sort by `fooled / shown` descending, take 5. Names come from the `ForgeRecord`. Stretch goal; return `[]` until implemented.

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
