// Local stand-in for '@devvit/web/server'. Used by the test suite and by `npm run dev:local`.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createMemoryRedis, type MemoryRedis } from './memoryRedis';

export type RequestCtx = {
  userId?: string;
  username?: string;
  postId?: string;
  subredditName: string;
};

const als = new AsyncLocalStorage<RequestCtx>();
const g = globalThis as unknown as {
  __clutchStore?: MemoryRedis;
  __clutchPostCounter?: number;
};

const store = (): MemoryRedis => (g.__clutchStore ??= createMemoryRedis());

/** Wipe all data (tests call this before each test). */
export function resetStore(): void {
  g.__clutchStore = createMemoryRedis();
  g.__clutchPostCounter = 0;
}

/** Run code as a given user on a given post, exactly like Reddit supplies `context` per request. */
export function runAs<T>(ctx: RequestCtx, fn: () => Promise<T> | T): Promise<T> | T {
  return als.run(ctx, fn);
}

const DEFAULT_CTX: RequestCtx = { subredditName: 'clutch_local' };

export const context = new Proxy({} as RequestCtx, {
  get: (_t, prop: string) => (als.getStore() ?? DEFAULT_CTX)[prop as keyof RequestCtx],
});

// A stable object that always delegates to the current store, so resetStore() is safe.
export const redis = new Proxy({} as MemoryRedis, {
  get: (_t, prop: string) => (...args: unknown[]) =>
    (store() as unknown as Record<string, (...a: unknown[]) => unknown>)[prop]!(...args),
});

export const reddit = {
  async submitCustomPost(opts: { title: string }) {
    g.__clutchPostCounter = (g.__clutchPostCounter ?? 0) + 1;
    const id = `t3_local${g.__clutchPostCounter}`;
    return {
      id,
      title: opts.title,
      async addComment(_o: { text: string }) {
        return { id: 't1_local', async distinguish(_sticky?: boolean) {} };
      },
    };
  },
  async getPostById(id: string) {
    return { id, permalink: `/r/clutch_local/comments/${id.replace('t3_', '')}/` };
  },
  async getCurrentUsername(): Promise<string | undefined> {
    return (als.getStore() ?? DEFAULT_CTX).username;
  },
  async subscribeToCurrentSubreddit(): Promise<void> {},
  async setUserFlair(_o: unknown): Promise<void> {},
};

export const createServer = (): never => {
  throw new Error('createServer is not available in the local harness');
};
export const getServerPort = (): number => 0;
