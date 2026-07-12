import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { drainJobs, enqueueJob } from "@/server/services/jobs";
import { findExperimentsDueForEvaluation } from "@/server/services/experiments";
import {
  canPerformRestrictedAction,
  deriveAccess,
  processTrialMilestones,
} from "@/server/services/access";
import { getCtxOrThrow } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { toUserMessage, AppError } from "@/server/lib/errors";

export const runtime = "nodejs";

const MONITOR_INTERVAL_HOURS = 20;

/** Org IDs currently allowed to run restricted/automated work. */
async function activeOrgIds(): Promise<Set<string>> {
  const orgs = await db.select().from(schema.organizations);
  return new Set(
    orgs.filter((o) => canPerformRestrictedAction(deriveAccess(o))).map((o) => o.id),
  );
}

/**
 * The autonomous sweep (Phase 4): enqueue evaluation jobs for running
 * auto-conclude experiments and daily competitor-monitoring runs, then
 * drain the queue. Point a scheduler (e.g. Vercel Cron) at this route.
 * Orgs whose trial has expired (or that are suspended) are skipped — no
 * automated workflows run for them until full access is activated.
 */
async function enqueueSweepJobs(): Promise<{ evaluations: number; monitors: number }> {
  const active = await activeOrgIds();

  // 1. Experiments due for automated winner evaluation.
  const due = await findExperimentsDueForEvaluation(10);
  let evaluations = 0;
  for (const exp of due) {
    if (!active.has(exp.orgId)) continue;
    await enqueueJob({
      orgId: exp.orgId,
      type: "experiment_evaluate",
      payload: { experimentId: exp.id },
      maxAttempts: 1,
    });
    evaluations++;
  }

  // 2. Orgs with tracked competitor pages, monitored at most once per interval.
  const orgsWithSnapshots = await db
    .selectDistinct({ orgId: schema.competitorSnapshots.orgId })
    .from(schema.competitorSnapshots);
  let monitors = 0;
  const cutoff = new Date(Date.now() - MONITOR_INTERVAL_HOURS * 60 * 60 * 1000);
  for (const { orgId } of orgsWithSnapshots) {
    if (!active.has(orgId)) continue;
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
  return { evaluations, monitors };
}

/**
 * Runs the scheduled work: trial milestone notifications first (idempotent —
 * the unique constraint absorbs repeat runs), then the Phase 4 sweep + drain.
 * Auth: CRON_SECRET bearer (Vercel Cron / external scheduler) or an
 * org-admin session.
 */
async function runScheduledWork(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!(cronSecret && auth === `Bearer ${cronSecret}`)) {
    const ctx = await getCtxOrThrow();
    requirePermission(ctx, "org:manage");
  }
  const trials = await processTrialMilestones();
  const sweep = await enqueueSweepJobs();
  const outcomes = await drainJobs(20);
  return NextResponse.json({ trials, sweep, drained: outcomes.length, outcomes });
}

export async function POST(req: Request) {
  try {
    return await runScheduledWork(req);
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}

/** Vercel Cron invokes with GET (Authorization: Bearer CRON_SECRET). */
export async function GET(req: Request) {
  try {
    return await runScheduledWork(req);
  } catch (err) {
    const status = err instanceof AppError ? err.status : 500;
    return NextResponse.json({ error: toUserMessage(err) }, { status });
  }
}
