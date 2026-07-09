import { logger } from "./logger";

/** Exponential backoff with jitter for flaky external calls (Claude, Slack). */
export async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  {
    attempts = 3,
    baseDelayMs = 500,
    retryOn = () => true,
  }: {
    attempts?: number;
    baseDelayMs?: number;
    retryOn?: (err: unknown) => boolean;
  } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i === attempts - 1 || !retryOn(err)) break;
      const delay = baseDelayMs * 2 ** i * (0.5 + Math.random());
      logger.warn(`retrying ${label}`, { attempt: i + 1, delayMs: Math.round(delay) });
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}
