import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { listDrafts } from "@/server/services/drafts";
import { listShopifyPages } from "@/server/services/publishing";
import { shopifyForOrg } from "@/server/integrations/shopify/client";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { CreateDraftPageButton, PublishControls } from "./publish-buttons";

export const metadata = { title: "Shopify Publishing" };

const pageTone = {
  draft_created: "blue",
  published: "success",
  unpublished: "warning",
  deleted: "neutral",
  error: "danger",
} as const;

export default async function ShopifyPublishingPage() {
  const ctx = await requireCtx();
  const canPublish = hasPermission(ctx.role, "publishing:manage");
  const [ready, pages, cfg] = await Promise.all([
    listDrafts(ctx, { status: "ready_for_shopify" }),
    listShopifyPages(ctx),
    shopifyForOrg(ctx.orgId),
  ]);

  return (
    <div>
      <PageHeader
        title="Shopify Publishing"
        description="Module 9 — pages are created hidden, published only by an explicit human action, and can be rolled back. Every step is logged."
      />

      {!cfg && (
        <div className="mb-6">
          <Alert tone="warning">
            Shopify isn&apos;t configured — add a store domain and Admin API
            token (with <code>write_content</code> scope) in{" "}
            <Link href="/integrations" className="font-medium underline">
              Integrations
            </Link>
            . Nothing below will reach Shopify until then.
          </Alert>
        </div>
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Ready for Shopify"
            description="Approved drafts that finished design. Creating a page does NOT make it visible."
          />
          {ready.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              Nothing is ready — drafts arrive here through the Design Queue.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {ready.map(({ draft, brandName, nodeName }) => (
                <li
                  key={draft.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/drafts/${draft.id}`}
                      className="text-sm font-medium text-ink hover:text-accent-strong"
                    >
                      {draft.title}
                    </Link>
                    <div className="text-xs text-faint">
                      {brandName} → {nodeName} · v{draft.currentVersion}
                    </div>
                  </div>
                  {canPublish && cfg && <CreateDraftPageButton draftId={draft.id} />}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Deployments"
            description="Every Shopify page created from a draft, with its publish state and log."
          />
          {pages.length === 0 ? (
            <EmptyState
              title="No pages deployed yet"
              description="Create a hidden page from a ready draft above, then publish it explicitly."
            />
          ) : (
            <Table>
              <THead cols={["Page", "Draft", "Page state", "Draft state", "Log", ""]} />
              <tbody>
                {pages.map(({ page, draftTitle, draftStatus, brandName }) => (
                  <TRow key={page.id}>
                    <TCell>
                      <div className="text-sm font-medium text-ink">{page.title}</div>
                      <div className="font-mono text-xs text-faint">
                        {page.storeDomain}/pages/{page.handle}
                        {page.status === "published" && (
                          <a
                            href={`https://${page.storeDomain}/pages/${page.handle}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 text-accent-strong hover:underline"
                          >
                            open ↗
                          </a>
                        )}
                      </div>
                    </TCell>
                    <TCell>
                      <Link
                        href={`/drafts/${page.draftId}`}
                        className="text-[13px] text-ink-soft hover:text-accent-strong"
                      >
                        {draftTitle.length > 40 ? `${draftTitle.slice(0, 39)}…` : draftTitle}
                      </Link>
                      <div className="text-xs text-faint">{brandName}</div>
                    </TCell>
                    <TCell>
                      <Badge tone={pageTone[page.status]}>
                        {page.status.replaceAll("_", " ")}
                      </Badge>
                    </TCell>
                    <TCell>
                      <StatusBadge status={draftStatus} />
                    </TCell>
                    <TCell>
                      <details className="text-xs text-muted">
                        <summary className="cursor-pointer text-accent-strong">
                          {page.log.length} entries
                        </summary>
                        <ul className="mt-1 space-y-0.5">
                          {page.log.map((entry, i) => (
                            <li key={i} className="font-mono text-[11px]">
                              {entry.at.slice(0, 16).replace("T", " ")} · {entry.action} ·{" "}
                              {entry.actor}
                              {entry.detail ? ` — ${entry.detail}` : ""}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </TCell>
                    <TCell className="text-right">
                      {canPublish && cfg && (
                        <PublishControls pageRecordId={page.id} status={page.status} />
                      )}
                    </TCell>
                  </TRow>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <p className="text-[13px] text-muted">
          Theme sections/templates (Assets) require a custom app with{" "}
          <code>write_themes</code> and land in Phase 4 via GraphQL{" "}
          <code>themeFilesUpsert</code> — pages are the safe publishing surface
          for now.
        </p>
      </div>
    </div>
  );
}
