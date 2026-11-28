interface CacheEntry<T> {
  value: T;
  storedAtMs: number;
  expiresAtMs: number;
}

const cacheStore = new Map<string, CacheEntry<unknown>>();

export function getFreshCache<T>(key: string, nowMs = Date.now()): T | null {
  const entry = cacheStore.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (nowMs <= entry.expiresAtMs) {
    return entry.value;
  }
  return null;
}

export function getStaleCache<T>(key: string): { value: T; storedAtMs: number } | null {
  const entry = cacheStore.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  return { value: entry.value, storedAtMs: entry.storedAtMs };
}

export function setCache<T>(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
  cacheStore.set(key, {
    value,
    storedAtMs: nowMs,
    expiresAtMs: nowMs + ttlMs,
  });
}

export function clearServerCache(): void {
  cacheStore.clear();
}
