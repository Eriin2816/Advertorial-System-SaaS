import { RateLimitError } from "./errors";

/**
 * In-memory sliding-window rate limiter — adequate for a single instance (MVP).
 * ⚠ Before scaling horizontally, swap the store for Redis/Upstash
 * (SECURITY_CHECKLIST §3). The call sites won't change.
 */

type Window = { count: number; resetAt: number };
const store = new Map<string, Window>();

const MAX_KEYS = 10_000;

function sweep(now: number) {
  if (store.size < MAX_KEYS) return;
  for (const [k, w] of store) if (w.resetAt <= now) store.delete(k);
}

export function checkRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): void {
  const now = Date.now();
  sweep(now);
  const w = store.get(key);
  if (!w || w.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  w.count += 1;
  if (w.count > limit) throw new RateLimitError();
}

export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 5 * 60_000 },
  register: { limit: 5, windowMs: 10 * 60_000 },
  generation: { limit: 10, windowMs: 60_000 },
  analyticsIngest: { limit: 120, windowMs: 60_000 },
  mutation: { limit: 60, windowMs: 60_000 },
} as const;
