import NodeCache from 'node-cache';

export interface CacheStore {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T, ttlSeconds: number): void;
  del(key: string): void;
  has(key: string): boolean;
}

export class InMemoryCacheStore implements CacheStore {
  private cache: NodeCache;

  constructor() {
    this.cache = new NodeCache({
      stdTTL: 600, // default 10 minutes
      checkperiod: 120,
      useClones: false,
      // Bound memory: search keys are user-controlled, so an unbounded cache is a leak.
      // When full, node-cache throws on set; we swallow that below and just skip caching.
      maxKeys: 2000,
    });
  }

  get<T>(key: string): T | undefined {
    return this.cache.get<T>(key);
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    try {
      this.cache.set(key, value, ttlSeconds);
    } catch {
      // Cache full: serve uncached rather than failing the request.
    }
  }

  del(key: string): void {
    this.cache.del(key);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }
}

export const cacheStore: CacheStore = new InMemoryCacheStore();

// TTL Constants
export const TTL_SEARCH = 600;       // 10 minutes
export const TTL_SUBJECT = 3600;     // 1 hour (catalog rows change slowly)
export const TTL_BOOK_DETAIL = 3600; // 1 hour
export const TTL_DEGRADED = 60;      // partial results (one provider down): retry soon
export const TTL_COVER = 86400;      // 24 hours

// Request coalescing: concurrent identical cache misses share one upstream call
// (e.g. 9 homepage rows + several visitors hitting the same cold subject).
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(
  key: string,
  ttlSeconds: number | ((value: T) => number),
  load: () => Promise<T>
): Promise<{ value: T; hit: boolean }> {
  const hit = cacheStore.get<T>(key);
  if (hit !== undefined) return { value: hit, hit: true };

  let pending = inflight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = (async () => {
      // L2 (shared across serverless instances) before going upstream.
      const shared = await sharedGet<T>(key);
      if (shared !== undefined) {
        cacheStore.set(key, shared, 120);
        return shared;
      }
      const value = await load();
      const ttl = typeof ttlSeconds === 'function' ? ttlSeconds(value) : ttlSeconds;
      cacheStore.set(key, value, ttl);
      void sharedSet(key, value, ttl);
      return value;
    })().finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  return { value: await pending, hit: false };
}

// Optional shared L2 cache via Upstash/Vercel KV REST. Enabled only when env vars are set;
// every failure degrades to "no L2" so it can never break a request.
const KV_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

async function kv(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(KV_URL as string, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KV_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(1500),
  });
  if (!res.ok) throw new Error(`KV ${res.status}`);
  return ((await res.json()) as { result?: unknown }).result;
}

async function sharedGet<T>(key: string): Promise<T | undefined> {
  if (!KV_URL || !KV_TOKEN) return undefined;
  try {
    const raw = await kv(['GET', `shelfvan:${key}`]);
    return typeof raw === 'string' ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

async function sharedSet<T>(key: string, value: T, ttl: number): Promise<void> {
  if (!KV_URL || !KV_TOKEN) return;
  try {
    await kv(['SET', `shelfvan:${key}`, JSON.stringify(value), 'EX', ttl]);
  } catch {
    // ignore
  }
}
