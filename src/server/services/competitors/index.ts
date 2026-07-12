import { and, desc, eq } from "drizzle-orm";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit, auditExternal } from "@/server/services/audit";
import { getBrand } from "@/server/services/brands";
import { runJobNow } from "@/server/services/jobs";
import type { JobHandler } from "@/server/services/jobs";
import {
  anthropicClientForOrg,
  DEFAULT_MODEL,
} from "@/server/integrations/anthropic/client";
import { CompetitorAnalysisSchema } from "@/shared/schemas/competitor";
import {
  IntegrationError,
  NotFoundError,
  ValidationError,
} from "@/server/lib/errors";

const MAX_TEXT_BYTES = 60_000;
const FETCH_TIMEOUT_MS = 20_000;

/* ── Fetch & extract ─────────────────────────────────────────────────── */

/** Strip a page to readable text — no external parser, no script execution. */
export function extractReadableText(html: string): { title: string; text: string } {
  const title =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim().slice(0, 300) ?? "";
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*/g, "\n\n")
    .trim()
    .slice(0, MAX_TEXT_BYTES);
  return { title, text };
}

function looksBlocked(status: number, body: string): boolean {
  if (status === 403 || status === 503 || status === 429) return true;
  const head = body.slice(0, 4000).toLowerCase();
  return (
    head.includes("just a moment") ||
    head.includes("cf-challenge") ||
    head.includes("attention required") ||
    head.includes("captcha") ||
    head.includes("access denied")
  );
}

/** Shared fetch core (used by capture and by Phase 4 monitoring). */
async function performFetch(url: string): Promise<{
  status: "fetched" | "blocked" | "failed";
  error: string | null;
  title: string;
  text: string;
}> {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 AdvertsAI-Research/1.0",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const body = (await res.text()).slice(0, 2_000_000);

    if (looksBlocked(res.status, body)) {
      return {
        status: "blocked",
        error: `Fetch blocked (HTTP ${res.status}) — likely bot protection. Paste the page text manually.`,
        title: "",
        text: "",
      };
    }
    if (!res.ok) {
      return { status: "failed", error: `HTTP ${res.status}`, title: "", text: "" };
    }
    const extracted = extractReadableText(body);
    if (extracted.text.length < 200) {
      return {
        status: "blocked",
        error:
          "Page returned almost no readable text — likely JS-rendered or protected. Paste the page text manually.",
        title: extracted.title,
        text: "",
      };
    }
    return { status: "fetched", error: null, ...extracted };
  } catch (err) {
    return {
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
      title: "",
      text: "",
    };
  }
}

/** Job handler: fetch a competitor URL into its snapshot row. */
export const competitorFetchHandler: JobHandler = async (payload, { orgId }) => {
  const snapshotId = String(payload.snapshotId ?? "");
  const rows = await db
    .select()
    .from(schema.competitorSnapshots)
    .where(
      and(
        eq(schema.competitorSnapshots.id, snapshotId),
        eq(schema.competitorSnapshots.orgId, orgId),
      ),
    )
    .limit(1);
  const snapshot = rows[0];
  if (!snapshot) throw new Error("snapshot not found");

  const { status, error, title, text } = await performFetch(snapshot.url);

  await db
    .update(schema.competitorSnapshots)
    .set({
      status,
      error,
      pageTitle: title || null,
      extractedText: text || null,
      fetchedAt: new Date(),
    })
    .where(eq(schema.competitorSnapshots.id, snapshotId));

  if (status !== "fetched") throw new Error(error ?? "fetch failed");
  return { status, chars: text.length };
};

/* ── Claude analysis ─────────────────────────────────────────────────── */

/** Job handler: structured analysis of fetched/manual page text. */
export const competitorAnalyzeHandler: JobHandler = async (payload, { orgId }) => {
  const snapshotId = String(payload.snapshotId ?? "");
  const rows = await db
    .select()
    .from(schema.competitorSnapshots)
    .where(
      and(
        eq(schema.competitorSnapshots.id, snapshotId),
        eq(schema.competitorSnapshots.orgId, orgId),
      ),
    )
    .limit(1);
  const snapshot = rows[0];
  if (!snapshot) throw new Error("snapshot not found");
  if (!snapshot.extractedText) throw new Error("no page text to analyze");

  const client = await anthropicClientForOrg(orgId);
  const response = await client.messages.parse({
    model: DEFAULT_MODEL,
    max_tokens: 8000,
    thinking: { type: "adaptive" },
    system: `You analyze competitor direct-response landing pages for a marketing research library.
Rules:
1. Report ONLY what is present in the provided page text. Never infer performance, traffic, or results.
2. Quote hooks/headlines/CTAs/claims verbatim or near-verbatim from the text.
3. Note compliance-relevant observations (medical/financial/guarantee language) factually.`,
    output_config: { format: zodOutputFormat(CompetitorAnalysisSchema) },
    messages: [
      {
        role: "user",
        content: `Competitor: ${snapshot.competitorName}\nURL: ${snapshot.url}\nPage title: ${snapshot.pageTitle ?? "(unknown)"}\n\n<page_text>\n${snapshot.extractedText}\n</page_text>\n\nExtract the structured analysis.`,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new IntegrationError("Analysis failed — the model returned no valid output.");
  }

  await db
    .update(schema.competitorSnapshots)
    .set({
      analysis: response.parsed_output,
      status: "analyzed",
      analyzedAt: new Date(),
      error: null,
    })
    .where(eq(schema.competitorSnapshots.id, snapshotId));

  return {
    hooks: response.parsed_output.hooks.length,
    claims: response.parsed_output.claims.length,
    outputTokens: response.usage.output_tokens,
  };
};

/* ── Interactive service API ─────────────────────────────────────────── */

export async function listSnapshots(ctx: AuthCtx, brandId?: string) {
  requirePermission(ctx, "brands:read");
  const conditions = [eq(schema.competitorSnapshots.orgId, ctx.orgId)];
  if (brandId) conditions.push(eq(schema.competitorSnapshots.brandId, brandId));
  return db
    .select()
    .from(schema.competitorSnapshots)
    .where(and(...conditions))
    .orderBy(desc(schema.competitorSnapshots.updatedAt));
}

export async function getSnapshot(ctx: AuthCtx, snapshotId: string) {
  requirePermission(ctx, "brands:read");
  const rows = await db
    .select()
    .from(schema.competitorSnapshots)
    .where(
      and(
        eq(schema.competitorSnapshots.id, snapshotId),
        eq(schema.competitorSnapshots.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Snapshot not found.");
  return rows[0];
}

/** Create a snapshot and fetch it (competitor URL from the brand's list or ad-hoc). */
export async function captureCompetitorPage(
  ctx: AuthCtx,
  input: { brandId: string; competitorName: string; url: string },
) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, input.brandId);

  let url: URL;
  try {
    url = new URL(input.url);
  } catch {
    throw new ValidationError("Enter a valid URL.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new ValidationError("URL must be http(s).");
  }
  // SSRF guard: block obvious internal targets.
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(host)
  ) {
    throw new ValidationError("That URL isn't allowed.");
  }

  const [snapshot] = await db
    .insert(schema.competitorSnapshots)
    .values({
      orgId: ctx.orgId,
      brandId: input.brandId,
      competitorName: input.competitorName.trim().slice(0, 120),
      url: url.toString(),
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, "competitor.page_captured", {
    entityType: "competitor_snapshot",
    entityId: snapshot.id,
    metadata: { url: snapshot.url, competitor: snapshot.competitorName },
  });

  await runJobNow({
    orgId: ctx.orgId,
    type: "competitor_fetch",
    payload: { snapshotId: snapshot.id },
    createdBy: ctx.userId,
  });

  return getSnapshot(ctx, snapshot.id);
}

/** Manual fallback for blocked/JS-rendered pages. */
export async function savePastedPageText(
  ctx: AuthCtx,
  snapshotId: string,
  pastedText: string,
) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getSnapshot(ctx, snapshotId);
  const text = pastedText.trim().slice(0, MAX_TEXT_BYTES);
  if (text.length < 200) {
    throw new ValidationError("Paste at least a few paragraphs of page text.");
  }
  await db
    .update(schema.competitorSnapshots)
    .set({ extractedText: text, status: "manual", error: null, fetchedAt: new Date() })
    .where(eq(schema.competitorSnapshots.id, snapshotId));

  await audit(ctx, "competitor.text_pasted", {
    entityType: "competitor_snapshot",
    entityId: snapshotId,
    metadata: { chars: text.length },
  });
  return getSnapshot(ctx, snapshotId);
}

export async function analyzeSnapshot(ctx: AuthCtx, snapshotId: string) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  const snapshot = await getSnapshot(ctx, snapshotId);
  if (!snapshot.extractedText) {
    throw new ValidationError("Fetch the page (or paste its text) before analyzing.");
  }

  const job = await runJobNow({
    orgId: ctx.orgId,
    type: "competitor_analyze",
    payload: { snapshotId },
    createdBy: ctx.userId,
  });

  await audit(ctx, "competitor.page_analyzed", {
    entityType: "competitor_snapshot",
    entityId: snapshotId,
    metadata: { jobId: job.id, status: job.status, error: job.error },
  });

  if (job.status !== "succeeded") {
    throw new IntegrationError(job.error ?? "Analysis failed.");
  }
  return getSnapshot(ctx, snapshotId);
}

/* ── Phase 4: agentic competitor monitoring ──────────────────────────── */

/**
 * Word-shingle Jaccard similarity (0–100) between two extracted texts.
 * Deterministic — no model call needed to detect that a page changed.
 */
export function textSimilarity(a: string, b: string): number {
  const shingles = (s: string): Set<string> => {
    const words = s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const set = new Set<string>();
    for (let i = 0; i + 2 < words.length; i++) {
      set.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
    }
    return set;
  };
  const sa = shingles(a);
  const sb = shingles(b);
  if (sa.size === 0 && sb.size === 0) return 100;
  if (sa.size === 0 || sb.size === 0) return 0;
  let intersection = 0;
  for (const sh of sa) if (sb.has(sh)) intersection++;
  const union = sa.size + sb.size - intersection;
  return Math.round((intersection / union) * 100);
}

const CHANGE_THRESHOLD = 85; // similarity below this = meaningful change

/**
 * Job handler: re-capture every competitor URL already tracked for a brand
 * (payload {brandId}) or the whole org (empty payload), diff each new capture
 * against the previous snapshot of the same URL, and flag changes.
 * Runs autonomously via the cron sweep in /api/jobs/run.
 */
export const competitorMonitorHandler: JobHandler = async (payload, { orgId }) => {
  const brandId = payload.brandId ? String(payload.brandId) : null;

  // Monitor the URLs we have already captured at least once.
  const previous = await db
    .select()
    .from(schema.competitorSnapshots)
    .where(
      brandId
        ? and(
            eq(schema.competitorSnapshots.orgId, orgId),
            eq(schema.competitorSnapshots.brandId, brandId),
          )
        : eq(schema.competitorSnapshots.orgId, orgId),
    )
    .orderBy(desc(schema.competitorSnapshots.createdAt));

  // Latest snapshot per URL, only ones with text to diff against.
  const latestByUrl = new Map<string, (typeof previous)[number]>();
  for (const snap of previous) {
    if (!latestByUrl.has(snap.url)) latestByUrl.set(snap.url, snap);
  }

  let checked = 0;
  let changed = 0;
  const changes: { url: string; similarity: number }[] = [];

  for (const prev of latestByUrl.values()) {
    if (!prev.extractedText) continue;
    checked++;

    const result = await performFetch(prev.url);
    const similarity =
      result.status === "fetched"
        ? textSimilarity(prev.extractedText, result.text)
        : null;
    const isChanged = similarity != null && similarity < CHANGE_THRESHOLD;
    const changeNote =
      result.status !== "fetched"
        ? `Monitor re-fetch ${result.status}: ${result.error ?? ""}`.trim()
        : isChanged
          ? `Content shifted — ${similarity}% similar to the previous capture (threshold ${CHANGE_THRESHOLD}%).`
          : `No meaningful change (${similarity}% similar).`;

    const [snap] = await db
      .insert(schema.competitorSnapshots)
      .values({
        orgId,
        brandId: prev.brandId,
        competitorName: prev.competitorName,
        url: prev.url,
        status: result.status,
        pageTitle: result.title || null,
        extractedText: result.text || null,
        error: result.error,
        fetchedAt: new Date(),
        similarityToPrevious: similarity,
        changeDetected: isChanged,
        changeNote,
        createdBy: prev.createdBy,
      })
      .returning();

    if (isChanged) {
      changed++;
      changes.push({ url: prev.url, similarity: similarity! });
      await auditExternal(orgId, "system", "competitor-monitor", "competitor.change_detected", {
        entityType: "competitor_snapshot",
        entityId: snap.id,
        metadata: {
          competitor: prev.competitorName,
          url: prev.url,
          similarity,
        },
      });
    }
  }

  return { checked, changed, changes };
};

/** Interactive "Monitor now" for one brand's tracked competitor URLs. */
export async function monitorBrandCompetitors(ctx: AuthCtx, brandId: string) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, brandId);
  const job = await runJobNow({
    orgId: ctx.orgId,
    type: "competitor_monitor",
    payload: { brandId },
    createdBy: ctx.userId,
  });
  await audit(ctx, "competitor.monitor_run", {
    entityType: "brand",
    entityId: brandId,
    metadata: { jobId: job.id, status: job.status, result: job.result ?? null },
  });
  if (job.status !== "succeeded") {
    throw new IntegrationError(job.error ?? "Monitoring run failed.");
  }
  return job.result as { checked: number; changed: number };
}
