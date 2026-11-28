interface CacheEntry<T> {
  value: T;
  storedAtMs: number;
  expiresAtMs: number;
}

export const MAX_SERVER_CACHE_ENTRIES = 200;

const cacheStore = new Map<string, CacheEntry<unknown>>();

function isEntry<T>(entry: CacheEntry<unknown> | undefined): entry is CacheEntry<T> {
  return entry !== undefined;
}

function pruneCacheIfNeeded(nowMs: number): void {
  if (cacheStore.size < MAX_SERVER_CACHE_ENTRIES) return;

  for (const [k, entry] of cacheStore) {
    if (nowMs > entry.expiresAtMs) {
      cacheStore.delete(k);
    }
  }

  while (cacheStore.size >= MAX_SERVER_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (!oldestKey) break;
    cacheStore.delete(oldestKey);
  }
}

export function getFreshCache<T>(key: string, nowMs = Date.now()): T | null {
  const raw = cacheStore.get(key);
  if (!isEntry<T>(raw)) return null;
  if (nowMs <= raw.expiresAtMs) {
    return raw.value;
  }
  return null;
}

export function getStaleCache<T>(key: string): { value: T; storedAtMs: number } | null {
  const raw = cacheStore.get(key);
  if (!isEntry<T>(raw)) return null;
  return { value: raw.value, storedAtMs: raw.storedAtMs };
}

export function setCache<T>(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
  if (!cacheStore.has(key)) {
    pruneCacheIfNeeded(nowMs);
  }
  cacheStore.set(key, {
    value,
    storedAtMs: nowMs,
    expiresAtMs: nowMs + ttlMs,
  });
}

export function getServerCacheSize(): number {
  return cacheStore.size;
}

export function clearServerCache(): void {
  cacheStore.clear();
}
