import { beforeEach, describe, expect, it, vi } from 'vitest';

const { redis } = vi.hoisted(() => ({
  redis: {
    get: vi.fn(async () => undefined),
    incrBy: vi.fn(async () => 1),
    hIncrBy: vi.fn(async () => 1),
    hSet: vi.fn(async () => undefined),
    zIncrBy: vi.fn(async () => 1),
    set: vi.fn(async () => undefined),
  },
}));

vi.mock('../src/server/core/redisClient', () => ({ redis }));

import { recordJudgment } from '../src/server/core/rounds';

describe('lifetime profile judgment counters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('increments lifetime judged and caught counts for the judge', async () => {
    await recordJudgment(
      2, 'judge-user', 'round-123456', 1, 1, 'forge-2-user',
      true, 'author-user', true
    );

    expect(redis.hIncrBy).toHaveBeenCalledWith('user:judge-user:profile', 'judged', 1);
    expect(redis.hIncrBy).toHaveBeenCalledWith('user:judge-user:profile', 'caught', 1);
    expect(redis.hIncrBy).toHaveBeenCalledWith('user:author-user:profile', 'mineShown', 1);
    expect(redis.hIncrBy).toHaveBeenCalledWith('user:author-user:profile', 'mineFooled', 1);
  });

  it('does not increment lifetime caught when the judge misses', async () => {
    await recordJudgment(
      2, 'judge-user', 'round-654321', 0, 1, 'forge-2-user',
      true, 'author-user', false
    );

    expect(redis.hIncrBy).toHaveBeenCalledWith('user:judge-user:profile', 'judged', 1);
    expect(redis.hIncrBy).not.toHaveBeenCalledWith('user:judge-user:profile', 'caught', 1);
    expect(redis.hIncrBy).toHaveBeenCalledWith('user:author-user:profile', 'mineShown', 1);
    expect(redis.hIncrBy).not.toHaveBeenCalledWith('user:author-user:profile', 'mineFooled', 1);
  });
});
