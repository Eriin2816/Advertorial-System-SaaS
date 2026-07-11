import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { getDraftWithVersions } from "@/server/services/drafts";
import { hasPermission } from "@/server/auth/permissions";
import {
  Badge,
  Card,
  CardHeader,
  PageHeader,
  RiskBadge,
  StatusBadge,
} from "@/components/ui";
import { DraftActions } from "./draft-actions";

export const metadata = { title: "Draft" };

export default async function DraftDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const { id } = await params;
  const { v } = await searchParams;
  const ctx = await requireCtx();
  const { draft, brandName, nodeName, versions, approvals } =
    await getDraftWithVersions(ctx, id);

  const selectedVersion =
    versions.find((ver) => String(ver.version) === v) ?? versions[0];
  const content = selectedVersion.content;
  const flags = selectedVersion.complianceFlags;

  return (
    <div>
      <PageHeader
        title={draft.title}
        description={`${brandName} → ${nodeName} · ${draft.pageType.replaceAll("_", " ")} · persona: ${draft.persona}`}
        actions={<StatusBadge status={draft.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title={`Preview — v${selectedVersion.version}`}
              description={selectedVersion.revisionReason ?? undefined}
              actions={
                versions.length > 1 ? (
                  <div className="flex flex-wrap justify-end gap-1">
                    {versions.map((ver) => (
                      <Link
                        key={ver.id}
                        href={`/drafts/${draft.id}?v=${ver.version}`}
                      >
                        <Badge
                          tone={
                            ver.version === selectedVersion.version
                              ? "blue"
                              : "neutral"
                          }
                          className="cursor-pointer"
                        >
                          v{ver.version}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                ) : undefined
              }
            />
            <div className="space-y-6 px-6 py-6">
              <div>
                <h2 className="font-display text-2xl font-bold leading-tight text-ink">
                  {content.headlineOptions[0]}
                </h2>
                <p className="mt-2 text-[15px] italic text-ink-soft">
                  {content.hookOptions[0]}
                </p>
              </div>
              {content.sections.map((section) => (
                <section key={section.key}>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {section.heading}
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-soft">
                    {section.body}
                  </p>
                  {section.designNotes && (
                    <p className="mt-2 rounded-lg bg-primary-soft/60 px-3 py-1.5 text-[13px] text-primary">
                      🎨 {section.designNotes}
                    </p>
                  )}
                </section>
              ))}
              <div className="rounded-xl border border-line bg-sunken/50 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  CTA blocks
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {content.ctaBlocks.map((cta, i) => (
                    <li key={i} className="text-sm text-ink">
                      <span className="font-semibold">{cta.label}</span>{" "}
                      <span className="text-faint">({cta.placement})</span>
                      {cta.urgencyNote && (
                        <span className="text-muted"> — {cta.urgencyNote}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Alternative headlines & hooks" />
            <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
              <div>
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Headlines
                </h4>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
                  {content.headlineOptions.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Hooks
                </h4>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
                  {content.hookOptions.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ol>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <DraftActions
            draftId={draft.id}
            status={draft.status}
            canSendForReview={hasPermission(ctx.role, "drafts:send_for_review")}
            canRegenerate={hasPermission(ctx.role, "drafts:generate")}
            canArchive={hasPermission(ctx.role, "drafts:generate")}
          />

          {flags.length > 0 && (
            <Card>
              <CardHeader
                title="Compliance flags"
                description="High/critical flags require explicit approval."
              />
              <ul className="divide-y divide-line/70">
                {flags.map((f, i) => (
                  <li key={i} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] text-ink-soft">{f.detail}</span>
                      <RiskBadge level={f.severity} />
                    </div>
                    {f.excerpt && (
                      <p className="mt-1 font-mono text-xs text-faint">
                        “{f.excerpt}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {content.missingData.length > 0 && (
            <Card>
              <CardHeader title="Missing data — requires human input" />
              <ul className="space-y-1.5 px-5 py-4">
                {content.missingData.map((m, i) => (
                  <li key={i} className="flex gap-2 text-[13px] text-warning">
                    <span>⚠</span> {m}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Claims & proof used" />
            <div className="space-y-3 px-5 py-4">
              {content.claimsUsed.length === 0 && (
                <p className="text-[13px] text-muted">No library claims used.</p>
              )}
              {content.claimsUsed.map((c, i) => (
                <div key={i} className="text-[13px]">
                  <span className="text-ink-soft">{c.claimText}</span>{" "}
                  <Badge tone={c.sourceClaimId === "unsourced" ? "warning" : "success"}>
                    {c.sourceClaimId === "unsourced" ? "unsourced" : "approved"}
                  </Badge>
                </div>
              ))}
              {content.proofUsed.map((p, i) => (
                <div key={i} className="text-[13px] text-muted">
                  📎 {p.proofText} <span className="text-faint">({p.source})</span>
                </div>
              ))}
            </div>
          </Card>

          {[
            "approved",
            "approved_for_design",
            "sent_to_design",
            "ready_for_shopify",
            "published",
          ].includes(draft.status) && (
            <Card>
              <CardHeader
                title="Design handoff"
                description="Section-by-section export with wireframe metadata, CTA hierarchy, image prompts, and asset requirements."
              />
              <div className="flex gap-2 px-5 py-4">
                <a
                  href={`/api/drafts/${draft.id}/handoff?format=md&v=${selectedVersion.version}`}
                  className="inline-flex h-8 items-center rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-sunken"
                >
                  ⬇ Markdown package
                </a>
                <a
                  href={`/api/drafts/${draft.id}/handoff?format=json&v=${selectedVersion.version}`}
                  className="inline-flex h-8 items-center rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-sunken"
                >
                  ⬇ JSON (Figma-MCP ready)
                </a>
              </div>
            </Card>
          )}

          {(content.designNotes || content.shopifyBuildNotes) && (
            <Card>
              <CardHeader title="Handoff notes" />
              <div className="space-y-3 px-5 py-4 text-[13px] text-ink-soft">
                {content.designNotes && (
                  <div>
                    <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                      Design
                    </h4>
                    <p className="whitespace-pre-wrap">{content.designNotes}</p>
                  </div>
                )}
                {content.shopifyBuildNotes && (
                  <div>
                    <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                      Shopify build
                    </h4>
                    <p className="whitespace-pre-wrap">{content.shopifyBuildNotes}</p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {approvals.length > 0 && (
            <Card>
              <CardHeader title="Review history" />
              <ul className="divide-y divide-line/70">
                {approvals.map((a) => (
                  <li key={a.id} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <Badge
                        tone={
                          a.decision === "approved"
                            ? "success"
                            : a.decision === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {a.decision.replaceAll("_", " ")}
                      </Badge>
                      <span className="text-xs text-faint">
                        via {a.decidedVia} ·{" "}
                        {a.createdAt.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    {a.feedback && (
                      <p className="mt-1.5 text-[13px] text-ink-soft">
                        “{a.feedback}”
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-faint">
                      {a.slackUserName ? `@${a.slackUserName}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {draft.shareToken && (
            <Card className="px-5 py-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Preview link
              </h4>
              <p className="mt-1 text-[13px] text-muted">
                Renders the latest version as a landing page — no login needed.
              </p>
              <a
                href={`/preview/${draft.shareToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block break-all font-mono text-xs text-accent-strong hover:underline"
              >
                {`${process.env.APP_URL ?? ""}/preview/${draft.shareToken}`}
              </a>
            </Card>
          )}

          <Card className="px-5 py-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Generation metadata
            </h4>
            <dl className="mt-2 space-y-1 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted">Model</dt>
                <dd className="font-mono text-xs text-ink-soft">
                  {selectedVersion.model}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tokens in / out</dt>
                <dd className="tabular-nums text-ink-soft">
                  {selectedVersion.inputTokens ?? "—"} /{" "}
                  {selectedVersion.outputTokens ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Generated</dt>
                <dd className="text-ink-soft">
                  {selectedVersion.createdAt.toLocaleString()}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
