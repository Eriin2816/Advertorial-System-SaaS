import type { Metadata } from "next";
import { getInvitationByToken } from "@/server/services/orgs";
import { toUserMessage } from "@/server/lib/errors";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let orgName = "";
  let email = "";
  let role = "";
  let error: string | null = null;
  try {
    const row = await getInvitationByToken(token);
    orgName = row.orgName;
    email = row.invitation.email;
    role = row.invitation.role;
  } catch (err) {
    error = toUserMessage(err);
  }

  if (error) {
    return (
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          Invitation unavailable
        </h2>
        <p className="mt-2 text-sm text-muted">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
        Join {orgName}
      </h2>
      <p className="mt-1 text-sm text-muted">
        You&apos;ve been invited as{" "}
        <span className="font-medium text-ink-soft">
          {role.replaceAll("_", " ")}
        </span>{" "}
        ({email}).
      </p>
      <div className="mt-8">
        <InviteForm token={token} />
      </div>
    </div>
  );
}
