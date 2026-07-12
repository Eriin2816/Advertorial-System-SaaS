import { requireCtx } from "@/server/auth/session";
import { getOrg, listMembers } from "@/server/services/orgs";
import { hasPermission } from "@/server/auth/permissions";
import { MEMBER_ROLES } from "@/shared/types";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  PageHeader,
  Select,
} from "@/components/ui";
import {
  ProfileForm,
  InviteForm,
  ApproverRolesForm,
  RequestFullAccessForm,
} from "./settings-forms";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { getApproverRoles } from "@/shared/approvals";
import {
  getOpenFullAccessRequest,
  getOrgAccess,
} from "@/server/services/access";
import type { AccessState } from "@/shared/access";
import { changeRoleAction } from "./actions";

export const metadata = { title: "Settings" };

const ACCESS_BADGE: Record<
  AccessState,
  { tone: "blue" | "success" | "warning" | "danger" | "neutral"; label: string }
> = {
  TRIAL_ACTIVE: { tone: "blue", label: "Free trial" },
  TRIAL_EXPIRING: { tone: "warning", label: "Trial expiring" },
  TRIAL_EXPIRED: { tone: "danger", label: "Trial expired" },
  FULL_ACCESS: { tone: "success", label: "Full Access" },
  SUSPENDED: { tone: "neutral", label: "Suspended" },
};

const fmtUTC = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

export default async function SettingsPage() {
  const ctx = await requireCtx();
  const org = await getOrg(ctx);
  const members = await listMembers(ctx);
  const access = await getOrgAccess(ctx.orgId);
  const openRequest = await getOpenFullAccessRequest(ctx);
  const canManageMembers = hasPermission(ctx.role, "members:manage_roles");
  const canInvite = hasPermission(ctx.role, "members:invite");
  const canManageOrg = hasPermission(ctx.role, "org:manage");
  const accessBadge = ACCESS_BADGE[access.state];

  return (
    <div>
      <PageHeader
        title="Settings"
        description={`Workspace: ${org.name} · role changes take effect within 5 minutes (or on next sign-in).`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2" id="trial">
          <CardHeader
            title="Plan & access"
            description="Your 14-day free trial includes every feature. Payment is arranged with our team outside the app; full access is activated right after confirmation."
            actions={<Badge tone={accessBadge.tone}>{accessBadge.label}</Badge>}
          />
          <div className="grid gap-6 px-5 py-4 lg:grid-cols-2">
            <dl className="space-y-2 text-sm">
              {access.status === "trial" && (
                <>
                  <div className="flex justify-between">
                    <dt className="text-muted">Trial started</dt>
                    <dd className="text-ink-soft">{fmtUTC(access.trialStartedAt)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      {access.state === "TRIAL_EXPIRED" ? "Trial ended" : "Trial ends"}
                    </dt>
                    <dd className="font-medium text-ink">{fmtUTC(access.trialEndsAt)}</dd>
                  </div>
                  {access.daysRemaining != null && access.state !== "TRIAL_EXPIRED" && (
                    <div className="flex justify-between">
                      <dt className="text-muted">Days remaining</dt>
                      <dd className="font-medium text-ink">{access.daysRemaining}</dd>
                    </div>
                  )}
                  {access.state === "TRIAL_EXPIRED" && (
                    <p className="rounded-lg bg-sunken px-3 py-2 text-[12.5px] text-muted">
                      Your workspace is read-only: all data, drafts, analytics,
                      and integration credentials are preserved. Activating full
                      access restores everything instantly — no reconnection
                      needed.
                    </p>
                  )}
                </>
              )}
              {access.state === "FULL_ACCESS" && (
                <div className="flex justify-between">
                  <dt className="text-muted">Full access since</dt>
                  <dd className="font-medium text-ink">
                    {fmtUTC(access.fullAccessActivatedAt)}
                  </dd>
                </div>
              )}
              {access.state === "SUSPENDED" && (
                <p className="rounded-lg bg-sunken px-3 py-2 text-[12.5px] text-muted">
                  This workspace is suspended. Your data is preserved — contact
                  support to restore access.
                </p>
              )}
            </dl>
            <div>
              {access.state === "FULL_ACCESS" ? (
                <p className="text-sm text-muted">
                  You have full access to every AdvertsAI feature. Thanks for
                  being a customer!
                </p>
              ) : canManageOrg ? (
                openRequest ? (
                  <div className="rounded-lg border border-accent/25 bg-accent-soft px-3.5 py-3 text-[13px] text-accent-strong">
                    <b>Request received ({openRequest.status.replaceAll("_", " ")}).</b>{" "}
                    Our team will contact {openRequest.contactEmail} with payment
                    instructions. Access is activated immediately after
                    confirmation.
                  </div>
                ) : (
                  <RequestFullAccessForm />
                )
              ) : (
                <p className="text-sm text-muted">
                  Ask a workspace admin to request full access.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Profile" />
          <ProfileForm name={ctx.name} />
        </Card>

        <InstallPrompt />

        <Card>
          <CardHeader
            title="Workspace"
            description="Organization details."
          />
          <dl className="space-y-2 px-5 py-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Name</dt>
              <dd className="font-medium text-ink">{org.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Slug</dt>
              <dd className="font-mono text-xs text-ink-soft">{org.slug}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Created</dt>
              <dd className="text-ink-soft">
                {org.createdAt.toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </Card>

        {canManageOrg && (
          <Card className="lg:col-span-2">
            <CardHeader
              title="Who can approve drafts"
              description="Roles allowed to approve, reject, or request revisions. Super admin can always approve. Changes are audit-logged and apply immediately."
            />
            <ApproverRolesForm current={getApproverRoles(org.settings)} />
          </Card>
        )}

        <Card className="lg:col-span-2">
          <CardHeader
            title="Team"
            description="Invitations and role changes are audit-logged. Role changes invalidate the member's active sessions."
          />
          {canInvite && <InviteForm />}
          <ul className="divide-y divide-line/70 border-t border-line">
            {members.map((m) => (
              <li
                key={m.membershipId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-ink">
                    {m.name}
                    {m.userId === ctx.userId && (
                      <span className="ml-2 text-xs text-faint">(you)</span>
                    )}
                  </div>
                  <div className="text-xs text-faint">{m.email}</div>
                </div>
                {canManageMembers && m.userId !== ctx.userId ? (
                  <form action={changeRoleAction} className="flex items-center gap-2">
                    <input type="hidden" name="membershipId" value={m.membershipId} />
                    <Select name="role" defaultValue={m.role} className="!h-8 w-44 text-[13px]">
                      {MEMBER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r.replaceAll("_", " ")}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" size="sm" variant="secondary">
                      Update
                    </Button>
                  </form>
                ) : (
                  <Badge tone="blue">{m.role.replaceAll("_", " ")}</Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
