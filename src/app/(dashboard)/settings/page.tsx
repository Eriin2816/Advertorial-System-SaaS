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
import { ProfileForm, InviteForm, ApproverRolesForm } from "./settings-forms";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { getApproverRoles } from "@/shared/approvals";
import { changeRoleAction } from "./actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await requireCtx();
  const org = await getOrg(ctx);
  const members = await listMembers(ctx);
  const canManageMembers = hasPermission(ctx.role, "members:manage_roles");
  const canInvite = hasPermission(ctx.role, "members:invite");
  const canManageOrg = hasPermission(ctx.role, "org:manage");

  return (
    <div>
      <PageHeader
        title="Settings"
        description={`Workspace: ${org.name} · role changes take effect within 5 minutes (or on next sign-in).`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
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
