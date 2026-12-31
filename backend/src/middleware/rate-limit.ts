import type { NextFunction, Request, Response } from 'express';

export interface RateLimitConfig {
  /** Window length in milliseconds. */
  windowMs: number;
  /** Maximum number of requests allowed per key inside the window. */
  max: number;
}

export interface RateLimiterOptions extends RateLimitConfig {
  now?: () => number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_KEYS = 1000;

/**
 * Minimal in-memory fixed-window rate limiter keyed by client IP (RNF-07).
 * Fine for a single backend instance; a shared store would be needed to
 * enforce the same limit across several instances.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const now = options.now ?? (() => Date.now());
  const buckets = new Map<string, Bucket>();

  return function rateLimit(req: Request, res: Response, next: NextFunction): void {
    const key = req.ip ?? 'unknown';
    const current = now();

    if (buckets.size > MAX_TRACKED_KEYS) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= current) {
          buckets.delete(bucketKey);
        }
      }
    }

    const bucket = buckets.get(key);

    if (bucket === undefined || bucket.resetAt <= current) {
      buckets.set(key, { count: 1, resetAt: current + options.windowMs });
      next();
      return;
    }

    bucket.count += 1;

    if (bucket.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - current) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({ error: 'Too many requests, please try again later' });
      return;
    }

    next();
  };
}
