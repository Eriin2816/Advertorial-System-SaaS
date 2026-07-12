import { and, desc, eq, gte } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getBrand } from "@/server/services/brands";
import { ValidationError } from "@/server/lib/errors";
import { AD_SOURCES, type AdSource } from "@/shared/types";

/**
 * Module 4D — ad & performance data. Manual/CSV import tagged by source.
 * Meta/Google/Foreplay API sync will write into the same table when
 * credentials and API contracts are available (TASKS.md leftovers).
 * All figures are imported — the system never invents performance data.
 */

const MAX_IMPORT_ROWS = 500;

export interface AdMetricRow {
  campaign: string;
  adRef?: string;
  dateStart: string; // YYYY-MM-DD
  dateEnd: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue?: number | null;
  notes?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseNumber(raw: string, field: string, line: number): number {
  const n = Number(raw.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) {
    throw new ValidationError(`Line ${line}: "${field}" must be a non-negative number.`);
  }
  return n;
}

/**
 * CSV contract (header required, comma-separated):
 * campaign,date_start,date_end,spend,impressions,clicks,conversions[,revenue][,ad_ref][,notes]
 */
export function parseAdMetricsCsv(csvText: string): AdMetricRow[] {
  const lines = csvText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new ValidationError("CSV needs a header row and at least one data row.");
  }
  const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
  const required = [
    "campaign",
    "date_start",
    "date_end",
    "spend",
    "impressions",
    "clicks",
    "conversions",
  ];
  for (const col of required) {
    if (!header.includes(col)) {
      throw new ValidationError(`CSV is missing the "${col}" column.`);
    }
  }
  if (lines.length - 1 > MAX_IMPORT_ROWS) {
    throw new ValidationError(`Import at most ${MAX_IMPORT_ROWS} rows at a time.`);
  }
  const idx = (name: string) => header.indexOf(name);

  return lines.slice(1).map((line, i) => {
    const cells = line.split(",").map((c) => c.trim());
    const lineNo = i + 2;
    const campaign = cells[idx("campaign")] ?? "";
    if (!campaign) throw new ValidationError(`Line ${lineNo}: campaign is required.`);
    const dateStart = cells[idx("date_start")] ?? "";
    const dateEnd = cells[idx("date_end")] ?? "";
    if (!DATE_RE.test(dateStart) || !DATE_RE.test(dateEnd)) {
      throw new ValidationError(`Line ${lineNo}: dates must be YYYY-MM-DD.`);
    }
    const revenueIdx = idx("revenue");
    const adRefIdx = idx("ad_ref");
    const notesIdx = idx("notes");
    return {
      campaign: campaign.slice(0, 300),
      adRef: adRefIdx >= 0 ? cells[adRefIdx]?.slice(0, 200) || undefined : undefined,
      dateStart,
      dateEnd,
      spend: parseNumber(cells[idx("spend")] ?? "", "spend", lineNo),
      impressions: Math.round(
        parseNumber(cells[idx("impressions")] ?? "0", "impressions", lineNo),
      ),
      clicks: Math.round(parseNumber(cells[idx("clicks")] ?? "0", "clicks", lineNo)),
      conversions: Math.round(
        parseNumber(cells[idx("conversions")] ?? "0", "conversions", lineNo),
      ),
      revenue:
        revenueIdx >= 0 && cells[revenueIdx]
          ? parseNumber(cells[revenueIdx], "revenue", lineNo)
          : null,
      notes: notesIdx >= 0 ? cells[notesIdx]?.slice(0, 500) || undefined : undefined,
    };
  });
}

export async function importAdMetrics(
  ctx: AuthCtx,
  input: {
    brandId: string;
    source: AdSource;
    productNodeId?: string | null;
    rows: AdMetricRow[];
  },
) {
  requirePermission(ctx, "analytics:read");
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, input.brandId);
  if (!AD_SOURCES.includes(input.source)) {
    throw new ValidationError("Unknown ad source.");
  }
  if (input.rows.length === 0) throw new ValidationError("Nothing to import.");

  for (const row of input.rows) {
    await db.insert(schema.adMetrics).values({
      orgId: ctx.orgId,
      brandId: input.brandId,
      productNodeId: input.productNodeId ?? null,
      source: input.source,
      campaign: row.campaign,
      adRef: row.adRef ?? null,
      dateStart: row.dateStart,
      dateEnd: row.dateEnd,
      spend: row.spend.toFixed(2),
      impressions: row.impressions,
      clicks: row.clicks,
      conversions: row.conversions,
      revenue: row.revenue != null ? row.revenue.toFixed(2) : null,
      notes: row.notes ?? null,
      createdBy: ctx.userId,
    });
  }

  await audit(ctx, "ad_metrics.imported", {
    entityType: "brand",
    entityId: input.brandId,
    metadata: { source: input.source, rows: input.rows.length },
  });
  return { imported: input.rows.length };
}

export async function listAdMetrics(ctx: AuthCtx, days = 90) {
  requirePermission(ctx, "analytics:read");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return db
    .select({
      metric: schema.adMetrics,
      brandName: schema.brands.name,
    })
    .from(schema.adMetrics)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.adMetrics.brandId))
    .where(
      and(
        eq(schema.adMetrics.orgId, ctx.orgId),
        gte(schema.adMetrics.createdAt, since),
      ),
    )
    .orderBy(desc(schema.adMetrics.dateEnd))
    .limit(300);
}

export interface AdSummary {
  brandId: string;
  brandName: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  cpa: number | null; // spend / conversions
  roas: number | null; // revenue / spend
  ctr: number | null; // clicks / impressions %
}

export async function summarizeAdPerformance(
  ctx: AuthCtx,
  days = 90,
): Promise<AdSummary[]> {
  const rows = await listAdMetrics(ctx, days);
  const byBrand = new Map<string, AdSummary>();
  for (const { metric, brandName } of rows) {
    const entry = byBrand.get(metric.brandId) ?? {
      brandId: metric.brandId,
      brandName,
      spend: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      cpa: null,
      roas: null,
      ctr: null,
    };
    entry.spend += Number(metric.spend);
    entry.impressions += metric.impressions;
    entry.clicks += metric.clicks;
    entry.conversions += metric.conversions;
    entry.revenue += metric.revenue != null ? Number(metric.revenue) : 0;
    byBrand.set(metric.brandId, entry);
  }
  return [...byBrand.values()].map((e) => ({
    ...e,
    spend: Math.round(e.spend * 100) / 100,
    revenue: Math.round(e.revenue * 100) / 100,
    cpa: e.conversions > 0 ? Math.round((e.spend / e.conversions) * 100) / 100 : null,
    roas: e.spend > 0 && e.revenue > 0 ? Math.round((e.revenue / e.spend) * 100) / 100 : null,
    ctr:
      e.impressions > 0
        ? Math.round((e.clicks / e.impressions) * 10000) / 100
        : null,
  }));
}
