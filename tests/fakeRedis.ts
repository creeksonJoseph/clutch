import { RedisMock } from './types';

const store = new Map<string, string>();
const hashes = new Map<string, Map<string, string>>();
const zsets = new Map<string, Map<string, number>>();

export function createFakeRedis(): RedisMock {
  return {
    get: async (key: string): Promise<string | null> => store.get(key) ?? null,
    set: async (key: string, value: string): Promise<void> => {
      store.set(key, value);
    },
    incrBy: async (key: string, value: number): Promise<number> => {
      const current = parseInt(store.get(key) ?? '0', 10);
      const next = current + value;
      store.set(key, String(next));
      return next;
    },
    hSet: async (key: string, fields: Record<string, string>): Promise<void> => {
      let hash = hashes.get(key);
      if (!hash) {
        hash = new Map();
        hashes.set(key, hash);
      }
      for (const [field, val] of Object.entries(fields)) {
        hash.set(field, val);
      }
    },
    hGet: async (key: string, field: string): Promise<string | null> => {
      return hashes.get(key)?.get(field) ?? null;
    },
    hGetAll: async (key: string): Promise<Record<string, string>> => {
      const hash = hashes.get(key);
      if (!hash) return {};
      return Object.fromEntries(hash);
    },
    hIncrBy: async (key: string, field: string, value: number): Promise<number> => {
      let hash = hashes.get(key);
      if (!hash) {
        hash = new Map();
        hashes.set(key, hash);
      }
      const current = parseInt(hash.get(field) ?? '0', 10);
      const next = current + value;
      hash.set(field, String(next));
      return next;
    },
    zAdd: async (key: string, ...members: { member: string; score: number }[]): Promise<void> => {
      let zset = zsets.get(key);
      if (!zset) {
        zset = new Map();
        zsets.set(key, zset);
      }
      for (const { member, score } of members) {
        zset.set(member, score);
      }
    },
    zIncrBy: async (key: string, member: string, score: number): Promise<number> => {
      let zset = zsets.get(key);
      if (!zset) {
        zset = new Map();
        zsets.set(key, zset);
      }
      const current = zset.get(member) ?? 0;
      const next = current + score;
      zset.set(member, next);
      return next;
    },
    zRange: async (
      key: string,
      start: number,
      stop: number,
      _options?: { by?: string; reverse?: boolean }
    ): Promise<{ member: string; score: number }[]> => {
      const zset = zsets.get(key);
      if (!zset) return [];
      const entries = Array.from(zset.entries()).sort((a, b) => a[1] - b[1]);
      return entries
        .slice(start, stop + 1)
        .map(([member, score]) => ({ member, score }));
    },
    zCard: async (key: string): Promise<number> => {
      return zsets.get(key)?.size ?? 0;
    },
    zScore: async (key: string, member: string): Promise<number | null> => {
      return zsets.get(key)?.get(member) ?? null;
    },
    expire: async (key: string, seconds: number): Promise<void> => {
      return;
    },
  };
}

export type RedisMock = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  incrBy: (key: string, value: number) => Promise<number>;
  hSet: (key: string, fields: Record<string, string>) => Promise<void>;
  hGet: (key: string, field: string) => Promise<string | null>;
  hGetAll: (key: string) => Promise<Record<string, string>>;
  hIncrBy: (key: string, field: string, value: number) => Promise<number>;
  zAdd: (key: string, ...members: { member: string; score: number }[]) => Promise<void>;
  zIncrBy: (key: string, member: string, score: number) => Promise<number>;
  zRange: (key: string, start: number, stop: number, options?: { by?: string; reverse?: boolean }) => Promise<{ member: string; score: number }[]>;
  zCard: (key: string) => Promise<number>;
  zScore: (key: string, member: string) => Promise<number | null>;
  expire: (key: string, seconds: number) => Promise<void>;
};