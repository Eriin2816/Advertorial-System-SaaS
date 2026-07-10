import { NextResponse } from "next/server";
import {
  ingestEvent,
  trackEventSchema,
} from "@/server/services/analytics";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import { toUserMessage, AppError } from "@/server/lib/errors";
import { logger } from "@/server/lib/logger";

export const runtime = "nodejs";

/**
 * Public event ingestion (Module 10 foundation).
 * Protection: org tracking key + per-IP rate limit + strict schema + size caps.
 */
export async function POST(req: Request) {
  if (process.env.FEATURE_ANALYTICS_INGEST === "false") {
    return NextResponse.json({ error: "disabled" }, { status: 503 });
  }
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    checkRateLimit(`track:${ip}`, RATE_LIMITS.analyticsIngest);

    const key = req.headers.get("x-tracking-key") ?? "";
    const body = await req.json().catch(() => null);
    const parsed = trackEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "invalid event payload" },
        { status: 400 },
      );
    }

    await ingestEvent(key, parsed.data);
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    if (status >= 500) logger.error("analytics ingest failed", { err: String(err) });
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}
