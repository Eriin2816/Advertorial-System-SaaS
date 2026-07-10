import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listDrafts } from "@/server/services/drafts";
import { hasPermission } from "@/server/auth/permissions";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { DesignTransition } from "../drafts/[id]/draft-actions";
import { FigmaSend } from "./figma-send";
import { figmaForOrg } from "@/server/integrations/figma/client";
import type { DraftStatus } from "@/shared/types";

export const metadata = { title: "Design Queue" };

const LANES: {
  status: DraftStatus;
  title: string;
  description: string;
  nextAction?: { to: DraftStatus; label: string };
}[] = [
  {
    status: "approved",
    title: "Approved — ready for design",
    description: "Copy approved by review. Move into the design pipeline.",
    nextAction: { to: "approved_for_design", label: "Accept into design →" },
  },
  {
    status: "approved_for_design",
    title: "In design prep",
    description:
      "Download the handoff package, or post it straight into the Figma file as a comment.",
    nextAction: { to: "sent_to_design", label: "Mark sent to design →" },
  },
  {
    status: "sent_to_design",
    title: "With design",
    description: "Design in progress in Figma.",
    nextAction: { to: "ready_for_shopify", label: "Design done → Shopify prep" },
  },
  {
    status: "ready_for_shopify",
    title: "Ready for Shopify",
    description: "Publish from the Shopify Publishing section.",
  },
];

export default async function DesignQueuePage() {
  const ctx = await requireCtx();
  const canManage = hasPermission(ctx.role, "design:manage");
  const canPublishPrep = hasPermission(ctx.role, "publishing:manage");

  const figma = await figmaForOrg(ctx.orgId);
  const drafts = await listDrafts(ctx, {
    status: LANES.map((l) => l.status),
  });
  const byStatus = new Map<DraftStatus, typeof drafts>();
  for (const lane of LANES) {
    byStatus.set(
      lane.status,
      drafts.filter((d) => d.draft.status === lane.status),
    );
  }
  const total = drafts.length;

  return (
    <div>
      <PageHeader
        title="Design Queue"
        description="Approved copy flowing toward design and Shopify. Figma handoff automation arrives in Phase 2."
      />

      {total === 0 ? (
        <EmptyState
          title="Queue is empty"
          description="Approved drafts land here automatically after review."
        />
      ) : (
        <div className="space-y-6">
          {LANES.map((lane) => {
            const items = byStatus.get(lane.status) ?? [];
            if (items.length === 0) return null;
            const canAct =
              lane.status === "sent_to_design" || lane.status === "ready_for_shopify"
                ? canPublishPrep
                : canManage;
            return (
              <Card key={lane.status}>
                <CardHeader
                  title={lane.title}
                  description={lane.description}
                  actions={<Badge tone="cyan">{items.length}</Badge>}
                />
                <ul className="divide-y divide-line/70">
                  {items.map(({ draft, brandName, nodeName }) => (
                    <li
                      key={draft.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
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
                      <div className="flex items-center gap-3">
                        <a
                          href={`/api/drafts/${draft.id}/handoff?format=md`}
                          className="text-[13px] font-medium text-accent-strong hover:underline"
                          title="Download design handoff package"
                        >
                          ⬇ Handoff
                        </a>
                        {lane.status === "approved_for_design" && canManage && (
                          <FigmaSend
                            draftId={draft.id}
                            defaultFileKey={figma?.defaultFileKey ?? ""}
                            configured={Boolean(figma)}
                          />
                        )}
                        <StatusBadge status={draft.status} />
                        {lane.nextAction && canAct && (
                          <DesignTransition
                            draftId={draft.id}
                            to={lane.nextAction.to}
                            label={lane.nextAction.label}
                          />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
