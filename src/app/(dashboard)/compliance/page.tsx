import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { requireCtx } from "@/server/auth/session";
import { listClaims } from "@/server/services/claims";
import { db, schema } from "@/server/db/client";
import {
  Badge,
  Card,
  CardHeader,
  PageHeader,
  RiskBadge,
} from "@/components/ui";
import { SENSITIVE_CLAIM_CATEGORIES } from "@/shared/types";

export const metadata = { title: "Compliance" };

export default async function CompliancePage() {
  const ctx = await requireCtx();
  const restricted = await listClaims(ctx, { type: "restricted" });

  // Draft versions that carry compliance flags — these require explicit review.
  const flaggedVersions = await db
    .select({
      draftId: schema.draftVersions.draftId,
      version: schema.draftVersions.version,
      complianceFlags: schema.draftVersions.complianceFlags,
      title: schema.advertorialDrafts.title,
      status: schema.advertorialDrafts.status,
    })
    .from(schema.draftVersions)
    .innerJoin(
      schema.advertorialDrafts,
      eq(schema.advertorialDrafts.id, schema.draftVersions.draftId),
    )
    .where(
      and(
        eq(schema.draftVersions.orgId, ctx.orgId),
        sql`jsonb_array_length(${schema.draftVersions.complianceFlags}) > 0`,
      ),
    )
    .limit(50);

  return (
    <div>
      <PageHeader
        title="Compliance"
        description="Restricted claims, sensitive categories, and drafts that carry compliance flags."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Restricted claims"
            description="Every generated draft is scanned against these."
          />
          {restricted.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              No restricted claims defined.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {restricted.map(({ claim, brandName }) => (
                <li
                  key={claim.id}
                  className="flex items-start justify-between gap-3 px-5 py-3"
                >
                  <div>
                    <div className="text-sm text-ink">{claim.text}</div>
                    <div className="mt-0.5 text-xs text-faint">
                      {brandName} · {claim.category.replaceAll("_", " ")}
                    </div>
                  </div>
                  <RiskBadge level={claim.riskLevel} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Flagged drafts"
              description="Versions with restricted-claim or sensitive-category hits."
            />
            {flaggedVersions.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                No flagged drafts. Flags appear automatically when the
                compliance scan finds issues in generated copy.
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {flaggedVersions.map((v) => (
                  <li key={`${v.draftId}-${v.version}`} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        href={`/drafts/${v.draftId}`}
                        className="text-sm font-medium text-ink hover:text-accent-strong"
                      >
                        {v.title}{" "}
                        <span className="text-xs text-faint">
                          v{v.version}
                        </span>
                      </Link>
                      <Badge tone="warning">
                        {v.complianceFlags.length} flag
                        {v.complianceFlags.length === 1 ? "" : "s"}
                      </Badge>
                    </div>
                    <ul className="mt-1.5 space-y-1">
                      {v.complianceFlags.slice(0, 3).map((f, i) => (
                        <li key={i} className="text-xs text-muted">
                          <span className="font-medium text-warning">
                            [{f.severity}]
                          </span>{" "}
                          {f.detail}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Sensitive categories" />
            <div className="flex flex-wrap gap-2 px-5 py-4">
              {SENSITIVE_CLAIM_CATEGORIES.map((c) => (
                <Badge key={c} tone="warning">
                  {c.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
            <p className="border-t border-line px-5 py-3 text-[13px] text-muted">
              Claims in these categories always carry high or critical risk and
              require explicit human approval before any use.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
