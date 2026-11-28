interface Bucket {
  timestamps: number[];
}

const MAX_RATE_LIMIT_BUCKETS = 1000;
const buckets = new Map<string, Bucket>();

function pruneStaleBuckets(cutoff: number): void {
  for (const [bucketKey, entry] of buckets) {
    const active = entry.timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      buckets.delete(bucketKey);
    } else {
      entry.timestamps = active;
    }
  }
  while (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs = Date.now()
): { allowed: boolean; remaining: number } {
  const cutoff = nowMs - windowMs;
  if (!buckets.has(key) && buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
    pruneStaleBuckets(cutoff);
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0 };
  }

  bucket.timestamps.push(nowMs);
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
  };
}

export function clearRateLimitBuckets(): void {
  buckets.clear();
}
