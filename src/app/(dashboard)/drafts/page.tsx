import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listDrafts } from "@/server/services/drafts";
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
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const ctx = await requireCtx();
  const statusFilter =
    status && DRAFT_STATUSES.includes(status as DraftStatus)
      ? (status as DraftStatus)
      : undefined;
  const drafts = await listDrafts(ctx, { status: statusFilter });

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

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href="/drafts">
          <Badge tone={!statusFilter ? "blue" : "neutral"} className="cursor-pointer">
            all
          </Badge>
        </Link>
        {DRAFT_STATUSES.map((s) => (
          <Link key={s} href={`/drafts?status=${s}`}>
            <Badge
              tone={statusFilter === s ? "blue" : "neutral"}
              className="cursor-pointer"
            >
              {s.replaceAll("_", " ")}
            </Badge>
          </Link>
        ))}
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
      )}
    </div>
  );
}
