// In-memory Redis that mimics the Devvit Redis client closely enough to catch real bugs.
// Notes on fidelity:
// - missing keys return undefined (like Devvit), not null
// - zRange supports by: 'rank' (default, indices) and by: 'score' (score bounds, inclusive)
type ZRangeOptions = { by?: 'rank' | 'score' | 'lex'; reverse?: boolean; limit?: { offset: number; count: number } };

export function createMemoryRedis() {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const zsets = new Map<string, Map<string, number>>();

  const hashOf = (key: string): Map<string, string> => {
    let h = hashes.get(key);
    if (!h) {
      h = new Map();
      hashes.set(key, h);
    }
    return h;
  };
  const zsetOf = (key: string): Map<string, number> => {
    let z = zsets.get(key);
    if (!z) {
      z = new Map();
      zsets.set(key, z);
    }
    return z;
  };

  return {
    async get(key: string): Promise<string | undefined> {
      return strings.get(key);
    },
    async set(key: string, value: string): Promise<string> {
      strings.set(key, String(value));
      return 'OK';
    },
    async del(...keys: string[]): Promise<void> {
      for (const k of keys) {
        strings.delete(k);
        hashes.delete(k);
        zsets.delete(k);
      }
    },
    async incrBy(key: string, value: number): Promise<number> {
      const next = parseInt(strings.get(key) ?? '0', 10) + value;
      strings.set(key, String(next));
      return next;
    },
    async expire(_key: string, _seconds: number): Promise<void> {},
    async hSet(key: string, fields: Record<string, string>): Promise<number> {
      const h = hashOf(key);
      let added = 0;
      for (const [f, v] of Object.entries(fields)) {
        if (!h.has(f)) added++;
        h.set(f, String(v));
      }
      return added;
    },
    async hGet(key: string, field: string): Promise<string | undefined> {
      return hashes.get(key)?.get(field);
    },
    async hGetAll(key: string): Promise<Record<string, string>> {
      return Object.fromEntries(hashes.get(key) ?? []);
    },
    async hIncrBy(key: string, field: string, value: number): Promise<number> {
      const h = hashOf(key);
      const next = parseInt(h.get(field) ?? '0', 10) + value;
      h.set(field, String(next));
      return next;
    },
    async zAdd(key: string, ...members: { member: string; score: number }[]): Promise<number> {
      const z = zsetOf(key);
      let added = 0;
      for (const { member, score } of members) {
        if (!z.has(member)) added++;
        z.set(member, score);
      }
      return added;
    },
    async zIncrBy(key: string, member: string, value: number): Promise<number> {
      const z = zsetOf(key);
      const next = (z.get(member) ?? 0) + value;
      z.set(member, next);
      return next;
    },
    async zScore(key: string, member: string): Promise<number | undefined> {
      return zsets.get(key)?.get(member);
    },
    async zCard(key: string): Promise<number> {
      return zsets.get(key)?.size ?? 0;
    },
    async zRange(
      key: string,
      start: number | string,
      stop: number | string,
      options: ZRangeOptions = {}
    ): Promise<{ member: string; score: number }[]> {
      const z = zsets.get(key);
      if (!z) return [];
      const all = [...z].map(([member, score]) => ({ member, score }));
      all.sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
      let out: { member: string; score: number }[];
      if (options.by === 'score') {
        const lo = Number(start);
        const hi = Number(stop);
        out = all.filter((e) => e.score >= lo && e.score <= hi);
        if (options.reverse) out.reverse();
      } else {
        const list = options.reverse ? [...all].reverse() : all;
        const s = Number(start) < 0 ? list.length + Number(start) : Number(start);
        const e = Number(stop) < 0 ? list.length + Number(stop) : Number(stop);
        out = list.slice(s, e + 1);
      }
      if (options.limit) out = out.slice(options.limit.offset, options.limit.offset + options.limit.count);
      return out;
    },
  };
}

export type MemoryRedis = ReturnType<typeof createMemoryRedis>;
