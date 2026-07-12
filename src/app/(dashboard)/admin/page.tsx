import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCtx } from "@/server/auth/session";
import { isPlatformAdmin } from "@/server/auth/platformAdmin";
import {
  listFullAccessRequests,
  listOrgAccess,
  listTrialAuditLogs,
} from "@/server/services/access";
import type { AccessState } from "@/shared/access";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import {
  ActivateFullAccessForm,
  ExtendTrialForm,
  RestoreForm,
  SetEndDateForm,
  SuspendForm,
} from "./admin-forms";

export const metadata = { title: "Platform Admin" };

const STATE_BADGE: Record<
  AccessState,
  { tone: "blue" | "cyan" | "success" | "warning" | "danger" | "neutral"; label: string }
> = {
  TRIAL_ACTIVE: { tone: "blue", label: "trial active" },
  TRIAL_EXPIRING: { tone: "warning", label: "trial expiring" },
  TRIAL_EXPIRED: { tone: "danger", label: "trial expired" },
  FULL_ACCESS: { tone: "success", label: "full access" },
  SUSPENDED: { tone: "neutral", label: "suspended" },
};

const FILTERS: { key: string; label: string; states: AccessState[] }[] = [
  { key: "all", label: "all", states: [] },
  { key: "active", label: "trial active", states: ["TRIAL_ACTIVE"] },
  { key: "expiring", label: "expiring", states: ["TRIAL_EXPIRING"] },
  { key: "expired", label: "expired", states: ["TRIAL_EXPIRED"] },
  { key: "full_access", label: "full access", states: ["FULL_ACCESS"] },
  { key: "suspended", label: "suspended", states: ["SUSPENDED"] },
];

const fmtDate = (d: Date | string | null | undefined) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

export default async function PlatformAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const ctx = await requireCtx();
  // Platform authority comes from PLATFORM_ADMIN_EMAILS (server env), never
  // from org roles — hide the page's existence from everyone else.
  if (!isPlatformAdmin(ctx.email)) notFound();

  const { filter } = await searchParams;
  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];

  const [orgs, requests, logs] = await Promise.all([
    listOrgAccess(ctx),
    listFullAccessRequests(ctx),
    listTrialAuditLogs(ctx),
  ]);

  const visible =
    activeFilter.states.length === 0
      ? orgs
      : orgs.filter((o) => activeFilter.states.includes(o.access.state));
  const openRequests = requests.filter((r) =>
    ["requested", "contacted", "payment_pending"].includes(r.request.status),
  );

  return (
    <div>
      <PageHeader
        title="Platform Admin — Client Trials"
        description="Organization access across the whole platform. Payment happens outside AdvertsAI; activate full access here after verifying it. Every action is audit-logged."
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key === "all" ? "/admin" : `/admin?filter=${f.key}`}>
            <Badge
              tone={activeFilter.key === f.key ? "blue" : "neutral"}
              className="cursor-pointer"
            >
              {f.label}
              {f.key !== "all" &&
                ` · ${orgs.filter((o) => f.states.includes(o.access.state)).length}`}
            </Badge>
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No organizations match this filter"
          description="Try a different access state."
        />
      ) : (
        <div className="space-y-3">
          {visible.map(({ org, access, members }) => {
            const badge = STATE_BADGE[access.state];
            return (
              <Card key={org.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[15px] font-semibold text-ink">
                        {org.name}
                      </span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      {access.daysRemaining != null &&
                        access.status === "trial" &&
                        access.state !== "TRIAL_EXPIRED" && (
                          <span className="text-xs text-muted">
                            {access.daysRemaining}d remaining
                          </span>
                        )}
                    </div>
                    <div className="mt-1 text-[12.5px] text-muted">
                      <span className="font-mono">{org.slug}</span> · created{" "}
                      {fmtDate(org.createdAt)} · {members} member
                      {members === 1 ? "" : "s"}
                    </div>
                    <div className="mt-1 text-[12.5px] text-faint">
                      Trial: {fmtDate(access.trialStartedAt)} →{" "}
                      {fmtDate(access.trialEndsAt)}
                      {org.paymentReference && (
                        <> · payment ref: <span className="font-mono">{org.paymentReference}</span></>
                      )}
                      {org.suspensionReason && access.state === "SUSPENDED" && (
                        <> · suspended: {org.suspensionReason}</>
                      )}
                    </div>
                  </div>
                </div>

                <details className="group mt-3 border-t border-line pt-3">
                  <summary className="cursor-pointer list-none text-[13px] font-medium text-accent-strong hover:text-accent [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Manage access ▾</span>
                    <span className="hidden group-open:inline">Close ▴</span>
                  </summary>
                  <div className="mt-4 grid gap-6 lg:grid-cols-2">
                    {access.state === "SUSPENDED" ? (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Restore
                        </h4>
                        <p className="text-[12.5px] text-muted">
                          Returns the org to{" "}
                          {org.fullAccessActivatedAt ? "full access" : "its trial"}.
                        </p>
                        <RestoreForm orgId={org.id} />
                      </div>
                    ) : (
                      <>
                        {access.status === "trial" && (
                          <div className="space-y-4">
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                                Extend trial
                              </h4>
                              <ExtendTrialForm orgId={org.id} />
                            </div>
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                                Custom end date
                              </h4>
                              <SetEndDateForm orgId={org.id} />
                            </div>
                          </div>
                        )}
                        <div className="space-y-4">
                          {access.status !== "full_access" && (
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                                Activate full access (after external payment)
                              </h4>
                              <ActivateFullAccessForm orgId={org.id} />
                            </div>
                          )}
                          <div>
                            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                              Suspend
                            </h4>
                            <SuspendForm orgId={org.id} />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </details>
              </Card>
            );
          })}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Full-access requests"
            description="Open requests from trial customers (payment handled externally)."
          />
          {openRequests.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-muted">
              No open requests.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {openRequests.map(({ request, orgName }) => (
                <li key={request.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink">{orgName}</span>
                    <Badge tone="cyan">{request.status.replaceAll("_", " ")}</Badge>
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-muted">
                    {request.contactEmail} · {fmtDate(request.createdAt)}
                  </div>
                  {request.note && (
                    <p className="mt-1 text-[12.5px] italic text-ink-soft">
                      “{request.note}”
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Trial & access audit log"
            description="Latest 100 trial/access events across all organizations."
          />
          {logs.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-muted">
              No trial events yet.
            </p>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-line/70 overflow-y-auto">
              {logs.map(({ log, orgName }) => (
                <li key={log.id} className="px-5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-accent-strong">
                      {log.action}
                    </span>
                    <span className="text-[11.5px] text-faint">
                      {new Date(log.createdAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "UTC",
                      })}{" "}
                      UTC
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-muted">
                    {orgName} · {log.actorLabel}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
