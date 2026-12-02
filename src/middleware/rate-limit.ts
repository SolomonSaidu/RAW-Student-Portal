import type { RequestHandler } from "express";

interface RateLimitOptions {
  windowMs?: number;
  max?: number;
  message?: string;
}

interface Hit {
  count: number;
  resetAt: number;
}

export const rateLimit = (options: RateLimitOptions = {}): RequestHandler => {
  const windowMs = options.windowMs ?? 60_000;
  const max = options.max ?? 100;
  const message = options.message ?? "Too many requests, please try again later";
  const hits = new Map<string, Hit>();

  const cleanup = (now: number) => {
    if (hits.size < 10_000) return;
    for (const [key, hit] of hits) {
      if (hit.resetAt <= now) hits.delete(key);
    }
  };

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? "unknown";
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      cleanup(now);
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        status: "error",
        error: { code: "RATE_LIMITED", message },
      });
    }

    return next();
  };
};
