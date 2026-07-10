import { and, desc, eq, like } from "drizzle-orm";
import { requireCtx } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { db, schema } from "@/server/db/client";
import { Badge, EmptyState, PageHeader, Table, TCell, THead, TRow } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Audit Logs" };

const FILTERS = [
  { key: "", label: "all" },
  { key: "draft.", label: "drafts" },
  { key: "claim.", label: "claims" },
  { key: "brand.", label: "brands" },
  { key: "member.", label: "team" },
  { key: "integration.", label: "integrations" },
  { key: "system.", label: "system" },
];

const actorTone = {
  user: "blue",
  slack: "cyan",
  system: "neutral",
} as const;

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const { action } = await searchParams;
  const ctx = await requireCtx();
  requirePermission(ctx, "audit:read");

  const conditions = [eq(schema.auditLogs.orgId, ctx.orgId)];
  if (action) conditions.push(like(schema.auditLogs.action, `${action}%`));

  const logs = await db
    .select()
    .from(schema.auditLogs)
    .where(and(...conditions))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(200);

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Append-only record of every sensitive action. Immutable — there is no code path that edits or deletes entries."
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key ? `/audit-logs?action=${f.key}` : "/audit-logs"}>
            <Badge
              tone={(action ?? "") === f.key ? "blue" : "neutral"}
              className="cursor-pointer"
            >
              {f.label}
            </Badge>
          </Link>
        ))}
      </div>

      {logs.length === 0 ? (
        <EmptyState title="No entries" description="Actions will appear here as they happen." />
      ) : (
        <Table>
          <THead cols={["Action", "Actor", "Entity", "Details", "When"]} />
          <tbody>
            {logs.map((log) => (
              <TRow key={log.id}>
                <TCell>
                  <span className="font-mono text-[12.5px] text-accent-strong">
                    {log.action}
                  </span>
                </TCell>
                <TCell>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={actorTone[log.actorType]}>{log.actorType}</Badge>
                    <span className="text-[13px] text-ink-soft">{log.actorLabel}</span>
                  </div>
                </TCell>
                <TCell className="text-[13px] text-muted">
                  {log.entityType ?? "—"}
                </TCell>
                <TCell className="max-w-md">
                  <span className="line-clamp-2 font-mono text-[11.5px] text-faint">
                    {JSON.stringify(log.metadata)}
                  </span>
                </TCell>
                <TCell className="whitespace-nowrap text-xs text-faint">
                  {log.createdAt.toLocaleString(undefined, {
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
