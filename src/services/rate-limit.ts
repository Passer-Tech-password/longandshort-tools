/**
 * Minimal in-memory rate limiter.
 *
 * Suitable for a single Node instance and for local development. In production
 * behind multiple serverless instances, replace the store with a shared backend
 * (e.g. Upstash Redis) — the interface below is intentionally small for that.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  bucket.count += 1;
  const allowed = bucket.count <= limit;
  return { allowed, remaining: Math.max(limit - bucket.count, 0), resetAt: bucket.resetAt };
}

/** Extract a best-effort client identifier for rate limiting. */
export function clientKey(headers: Headers, suffix = ''): string {
  const forwarded = headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
  return `${ip}${suffix ? `:${suffix}` : ''}`;
}

/** Occasionally prune expired buckets to avoid unbounded growth. */
export function pruneRateLimiter() {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}
