import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listDrafts } from "@/server/services/drafts";
import { getOrg } from "@/server/services/orgs";
import { canApproveDrafts } from "@/shared/approvals";
import { resolveCredential } from "@/server/services/integrations";
import { db, schema } from "@/server/db/client";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  RiskBadge,
} from "@/components/ui";
import { ReviewForm } from "./review-form";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const ctx = await requireCtx();
  const pending = await listDrafts(ctx, { status: "sent_for_review" });
  const org = await getOrg(ctx);
  const canReview = canApproveDrafts(ctx.role, org.settings);

  const slack = await resolveCredential(ctx.orgId, "slack", "SLACK_BOT_TOKEN");
  const slackConfigured = Boolean(slack.credential);

  const versionRows = pending.length
    ? await db
        .select()
        .from(schema.draftVersions)
        .where(
          and(
            eq(schema.draftVersions.orgId, ctx.orgId),
            inArray(
              schema.draftVersions.draftId,
              pending.map((p) => p.draft.id),
            ),
          ),
        )
        .orderBy(desc(schema.draftVersions.version))
    : [];
  const latestByDraft = new Map<string, (typeof versionRows)[number]>();
  for (const v of versionRows) {
    if (!latestByDraft.has(v.draftId)) latestByDraft.set(v.draftId, v);
  }

  return (
    <div>
      <PageHeader
        title="Approvals"
        description="Human review gate — no AI copy moves forward without a decision here or in Slack."
      />

      {!slackConfigured && (
        <div className="mb-4">
          <Alert tone="info">
            Slack isn&apos;t configured, so reviews happen here. Add a bot token
            and approval channel in Integrations to also route reviews to Slack.
          </Alert>
        </div>
      )}

      {pending.length === 0 ? (
        <EmptyState
          title="Nothing awaiting review"
          description="Drafts appear here when a strategist sends them for review."
        />
      ) : (
        <div className="space-y-4">
          {pending.map(({ draft, brandName, nodeName }) => {
            const version = latestByDraft.get(draft.id);
            const flags = version?.complianceFlags ?? [];
            const highRisk = flags.filter(
              (f) => f.severity === "high" || f.severity === "critical",
            );
            return (
              <Card key={draft.id} className="p-4 sm:p-5">
                {/* Stacks below lg so the decision buttons never crush the title */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 lg:flex-1">
                    <Link
                      href={`/drafts/${draft.id}`}
                      className="font-display text-[16px] font-semibold text-ink hover:text-accent-strong"
                    >
                      {draft.title}
                    </Link>
                    <div className="mt-0.5 text-[13px] text-muted">
                      {brandName} → {nodeName} · v{draft.currentVersion} ·{" "}
                      {draft.pageType.replaceAll("_", " ")} · persona:{" "}
                      {draft.persona}
                    </div>
                    {version && (
                      <p className="mt-2 line-clamp-2 text-sm italic text-ink-soft">
                        “{version.content.hookOptions[0]}”
                      </p>
                    )}
                    {highRisk.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge tone="danger">
                          requires explicit approval
                        </Badge>
                        {highRisk.slice(0, 3).map((f, i) => (
                          <span key={i} className="inline-flex items-center gap-1 text-xs text-muted">
                            <RiskBadge level={f.severity} />
                            {f.detail.slice(0, 60)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="w-full border-t border-line pt-4 lg:w-72 lg:shrink-0 lg:border-t-0 lg:pt-0">
                    {canReview ? (
                      <ReviewForm draftId={draft.id} />
                    ) : (
                      <p className="text-[13px] text-muted">
                        Your role can&apos;t approve or reject drafts.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
