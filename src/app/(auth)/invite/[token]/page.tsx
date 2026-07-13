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
      <div className="text-center">
        <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
          Invitation unavailable
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-soft">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
        Join {orgName}
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-soft">
        You&apos;ve been invited as{" "}
        <span className="font-medium text-ink">{role.replaceAll("_", " ")}</span>{" "}
        ({email}).
      </p>

      <div className="mt-9 rounded-2xl border border-white/10 bg-[#0c0f15]/70 p-6 text-left shadow-pop backdrop-blur-md sm:p-7">
        <InviteForm token={token} />
      </div>
    </div>
  );
}
