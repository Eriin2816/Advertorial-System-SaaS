import crypto from "node:crypto";

const TOLERANCE_SECONDS = 60 * 5;

/**
 * Slack request signature verification (SECURITY_CHECKLIST §5):
 * HMAC-SHA256 over `v0:{timestamp}:{rawBody}` with the signing secret,
 * constant-time compare, ±5 minute replay window.
 */
export function verifySlackSignature(args: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
}): boolean {
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  if (!signingSecret || !args.timestamp || !args.signature) return false;

  const ts = Number(args.timestamp);
  if (!Number.isFinite(ts)) return false;
  if (Math.abs(Date.now() / 1000 - ts) > TOLERANCE_SECONDS) return false;

  const base = `v0:${args.timestamp}:${args.rawBody}`;
  const expected = `v0=${crypto
    .createHmac("sha256", signingSecret)
    .update(base)
    .digest("hex")}`;

  const a = Buffer.from(expected);
  const b = Buffer.from(args.signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
