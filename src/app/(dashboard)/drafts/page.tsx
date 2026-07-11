import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listDrafts } from "@/server/services/drafts";
import { listBrands } from "@/server/services/brands";
import { DRAFT_STATUSES, type DraftStatus } from "@/shared/types";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  StatusBadge,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { Icon } from "@/components/icons";

export const metadata = { title: "Drafts" };

export default async function DraftsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; brand?: string }>;
}) {
  const { status, brand } = await searchParams;
  const ctx = await requireCtx();
  const statusFilter =
    status && DRAFT_STATUSES.includes(status as DraftStatus)
      ? (status as DraftStatus)
      : undefined;
  const brands = await listBrands(ctx);
  const brandFilter = brands.find((b) => b.id === brand)?.id;
  const drafts = await listDrafts(ctx, {
    status: statusFilter,
    brandId: brandFilter,
  });
  const filterHref = (s?: string, b?: string) => {
    const params = new URLSearchParams();
    if (s) params.set("status", s);
    if (b) params.set("brand", b);
    const q = params.toString();
    return q ? `/drafts?${q}` : "/drafts";
  };

  return (
    <div>
      <PageHeader
        title="Drafts"
        description="Every AI-generated draft with its version history and review status."
        actions={
          <Link href="/generator">
            <Button variant="accent">
              <Icon name="sparkle" className="h-3.5 w-3.5" />
              New draft
            </Button>
          </Link>
        }
      />

      <div className="mb-4 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          <Link href={filterHref(undefined, brandFilter)}>
            <Badge tone={!statusFilter ? "blue" : "neutral"} className="cursor-pointer">
              all
            </Badge>
          </Link>
          {DRAFT_STATUSES.map((s) => (
            <Link key={s} href={filterHref(s, brandFilter)}>
              <Badge
                tone={statusFilter === s ? "blue" : "neutral"}
                className="cursor-pointer"
              >
                {s.replaceAll("_", " ")}
              </Badge>
            </Link>
          ))}
        </div>
        {brands.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <Link href={filterHref(statusFilter, undefined)}>
              <Badge tone={!brandFilter ? "cyan" : "neutral"} className="cursor-pointer">
                all brands
              </Badge>
            </Link>
            {brands.map((b) => (
              <Link key={b.id} href={filterHref(statusFilter, b.id)}>
                <Badge
                  tone={brandFilter === b.id ? "cyan" : "neutral"}
                  className="cursor-pointer"
                >
                  {b.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </div>

      {drafts.length === 0 ? (
        <EmptyState
          title={statusFilter ? "No drafts with this status" : "No drafts yet"}
          description="Generate your first advertorial from a brand's product node."
          action={
            <Link href="/generator">
              <Button variant="accent">Open generator</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Mobile: card list (name, status, brand, date — spec Part 6) */}
          <ul className="space-y-3 sm:hidden">
            {drafts.map(({ draft, brandName, nodeName }) => (
              <li key={draft.id}>
                <Link
                  href={`/drafts/${draft.id}`}
                  className="block rounded-xl border border-line bg-surface p-4 shadow-card active:bg-sunken/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0 flex-1 text-sm font-medium leading-snug text-ink">
                      {draft.title}
                    </span>
                    <Badge tone="neutral">v{draft.currentVersion}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={draft.status} />
                    <span className="text-xs text-faint">
                      {draft.pageType.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted">
                    <span className="truncate">
                      {brandName} → {nodeName}
                    </span>
                    <span className="shrink-0 text-faint">
                      {draft.updatedAt.toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop/tablet: full table */}
          <div className="hidden sm:block">
            <Table>
              <THead cols={["Draft", "Brand / Node", "Type", "Version", "Status", "Updated"]} />
              <tbody>
                {drafts.map(({ draft, brandName, nodeName }) => (
                  <TRow key={draft.id}>
                    <TCell>
                      <Link
                        href={`/drafts/${draft.id}`}
                        className="font-medium text-ink hover:text-accent-strong"
                      >
                        {draft.title}
                      </Link>
                      <div className="mt-0.5 line-clamp-1 text-xs text-faint">
                        {draft.angle}
                      </div>
                    </TCell>
                    <TCell className="text-muted">
                      {brandName} → {nodeName}
                    </TCell>
                    <TCell className="text-muted">
                      {draft.pageType.replaceAll("_", " ")}
                    </TCell>
                    <TCell>
                      <Badge tone="neutral">v{draft.currentVersion}</Badge>
                    </TCell>
                    <TCell>
                      <StatusBadge status={draft.status} />
                    </TCell>
                    <TCell className="whitespace-nowrap text-xs text-faint">
                      {draft.updatedAt.toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TCell>
                  </TRow>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
