import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { drainJobs, enqueueJob } from "@/server/services/jobs";
import { findExperimentsDueForEvaluation } from "@/server/services/experiments";
import { getCtxOrThrow } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { toUserMessage, AppError } from "@/server/lib/errors";

export const runtime = "nodejs";

const MONITOR_INTERVAL_HOURS = 20;

/**
 * The autonomous sweep (Phase 4): enqueue evaluation jobs for running
 * auto-conclude experiments and daily competitor-monitoring runs, then
 * drain the queue. Point a scheduler (e.g. Vercel Cron) at this route.
 */
async function enqueueSweepJobs(): Promise<{ evaluations: number; monitors: number }> {
  // 1. Experiments due for automated winner evaluation.
  const due = await findExperimentsDueForEvaluation(10);
  for (const exp of due) {
    await enqueueJob({
      orgId: exp.orgId,
      type: "experiment_evaluate",
      payload: { experimentId: exp.id },
      maxAttempts: 1,
    });
  }

  // 2. Orgs with tracked competitor pages, monitored at most once per interval.
  const orgsWithSnapshots = await db
    .selectDistinct({ orgId: schema.competitorSnapshots.orgId })
    .from(schema.competitorSnapshots);
  let monitors = 0;
  const cutoff = new Date(Date.now() - MONITOR_INTERVAL_HOURS * 60 * 60 * 1000);
  for (const { orgId } of orgsWithSnapshots) {
    const recent = await db
      .select({ id: schema.jobs.id })
      .from(schema.jobs)
      .where(
        and(
          eq(schema.jobs.orgId, orgId),
          eq(schema.jobs.type, "competitor_monitor"),
          gte(schema.jobs.createdAt, cutoff),
          sql`${schema.jobs.status} != 'failed'`,
        ),
      )
      .orderBy(desc(schema.jobs.createdAt))
      .limit(1);
    if (recent.length === 0) {
      await enqueueJob({
        orgId,
        type: "competitor_monitor",
        payload: {},
        maxAttempts: 1,
      });
      monitors++;
    }
  }
  return { evaluations: due.length, monitors };
}

/**
 * Drains due jobs (after the sweep). Two auth paths:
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
    const sweep = await enqueueSweepJobs();
    const outcomes = await drainJobs(20);
    return NextResponse.json({ sweep, drained: outcomes.length, outcomes });
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}
