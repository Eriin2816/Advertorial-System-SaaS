import { NextResponse } from "next/server";
import { drainJobs } from "@/server/services/jobs";
import { getCtxOrThrow } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { toUserMessage, AppError } from "@/server/lib/errors";

export const runtime = "nodejs";

/**
 * Drains due jobs. Two auth paths:
 *  - admin session (org:manage), or
 *  - CRON_SECRET bearer token (for Vercel Cron / external scheduler).
 */
export async function POST(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const auth = req.headers.get("authorization");
    if (!(cronSecret && auth === `Bearer ${cronSecret}`)) {
      const ctx = await getCtxOrThrow();
      requirePermission(ctx, "org:manage");
    }
    const outcomes = await drainJobs(10);
    return NextResponse.json({ drained: outcomes.length, outcomes });
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}
