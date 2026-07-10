import { and, asc, eq, lte, sql } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { logger } from "@/server/lib/logger";

/**
 * Queue-shaped job execution (ARCHITECTURE §2.8).
 *
 * Phase 2 execution model: callers enqueue and (for interactive flows) await
 * `drainJobs()` in-request — the table gives persistence, retries with
 * backoff, and observability. A dedicated worker process (or a cron hitting
 * /api/jobs/run) can later claim the same table without changing callers.
 */

export type JobHandler = (
  payload: Record<string, unknown>,
  jobCtx: { orgId: string; jobId: string },
) => Promise<Record<string, unknown> | void>;

export async function enqueueJob(args: {
  orgId: string;
  type: string;
  payload: Record<string, unknown>;
  createdBy?: string;
  maxAttempts?: number;
}) {
  const [job] = await db
    .insert(schema.jobs)
    .values({
      orgId: args.orgId,
      type: args.type,
      payload: args.payload,
      maxAttempts: args.maxAttempts ?? 3,
      createdBy: args.createdBy ?? null,
    })
    .returning();
  return job;
}

const RETRY_BACKOFF_MS = [30_000, 120_000, 600_000];

/** Claim and run due jobs; returns per-job outcomes. */
export async function drainJobs(limit = 5) {
  // Lazy import breaks the module cycle (registry imports domain services,
  // which import this module to enqueue).
  const { JOB_HANDLERS } = await import("./registry");

  const due = await db
    .select()
    .from(schema.jobs)
    .where(
      and(eq(schema.jobs.status, "queued"), lte(schema.jobs.runAfter, new Date())),
    )
    .orderBy(asc(schema.jobs.runAfter))
    .limit(limit);

  const outcomes: { jobId: string; type: string; status: string }[] = [];

  for (const job of due) {
    // Claim: only proceed if we flip queued→running (safe under concurrency).
    const claimed = await db
      .update(schema.jobs)
      .set({
        status: "running",
        startedAt: new Date(),
        attempts: sql`${schema.jobs.attempts} + 1`,
      })
      .where(and(eq(schema.jobs.id, job.id), eq(schema.jobs.status, "queued")))
      .returning({ id: schema.jobs.id, attempts: schema.jobs.attempts });
    if (claimed.length === 0) continue;
    const attempts = claimed[0].attempts;

    const handler = JOB_HANDLERS[job.type];
    try {
      if (!handler) throw new Error(`No handler registered for job type "${job.type}"`);
      const result = await handler(job.payload, {
        orgId: job.orgId,
        jobId: job.id,
      });
      await db
        .update(schema.jobs)
        .set({
          status: "succeeded",
          finishedAt: new Date(),
          result: result ?? {},
          error: null,
        })
        .where(eq(schema.jobs.id, job.id));
      outcomes.push({ jobId: job.id, type: job.type, status: "succeeded" });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const willRetry = attempts < job.maxAttempts;
      await db
        .update(schema.jobs)
        .set(
          willRetry
            ? {
                status: "queued",
                error: message.slice(0, 2000),
                runAfter: new Date(
                  Date.now() +
                    (RETRY_BACKOFF_MS[attempts - 1] ??
                      RETRY_BACKOFF_MS[RETRY_BACKOFF_MS.length - 1]),
                ),
              }
            : {
                status: "failed",
                finishedAt: new Date(),
                error: message.slice(0, 2000),
              },
        )
        .where(eq(schema.jobs.id, job.id));
      logger.error("job failed", {
        jobId: job.id,
        type: job.type,
        attempts,
        willRetry,
        err: message,
      });
      outcomes.push({
        jobId: job.id,
        type: job.type,
        status: willRetry ? "requeued" : "failed",
      });
    }
  }

  return outcomes;
}

/** Enqueue and immediately drain — interactive flows that want the result now. */
export async function runJobNow(args: {
  orgId: string;
  type: string;
  payload: Record<string, unknown>;
  createdBy?: string;
}) {
  const job = await enqueueJob({ ...args, maxAttempts: 1 });
  await drainJobs(10);
  const [fresh] = await db
    .select()
    .from(schema.jobs)
    .where(eq(schema.jobs.id, job.id));
  return fresh;
}
