import Link from "next/link";
import { getOrgAccess } from "@/server/services/access";

const fmt = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

/**
 * Trial status banner — server-rendered from the authoritative access state
 * (never a client countdown). Severity scales with time remaining and it is
 * deliberately not dismissible: the ≤1-day and expired notices must stay
 * visible, and earlier notices are slim enough not to need dismissal.
 */
export async function TrialBanner({ orgId }: { orgId: string }) {
  const access = await getOrgAccess(orgId);
  if (access.state === "FULL_ACCESS") return null;

  const requestCta = (
    <Link
      href="/settings#trial"
      className="whitespace-nowrap rounded-lg border border-current/30 px-2.5 py-1 text-[12px] font-semibold hover:bg-white/40"
    >
      Request Full Access
    </Link>
  );

  if (access.state === "SUSPENDED") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-danger/20 bg-danger-soft px-4 py-2.5 text-[13px] text-danger sm:px-6">
        <span>
          <b>This workspace is suspended.</b> Your data is preserved. Contact
          support to restore access.
        </span>
        {requestCta}
      </div>
    );
  }

  if (access.state === "TRIAL_EXPIRED") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-danger/20 bg-danger-soft px-4 py-2.5 text-[13px] text-danger sm:px-6">
        <span>
          <b>Your free trial ended {fmt(access.trialEndsAt)}.</b> The workspace
          is now read-only — all data and integrations are preserved. Activate
          full access to continue creating.
        </span>
        {requestCta}
      </div>
    );
  }

  const days = access.daysRemaining ?? 0;
  const urgent = days <= 1; // final day
  const expiring = access.state === "TRIAL_EXPIRING"; // ≤ 3 days

  if (urgent || expiring) {
    const cls = urgent
      ? "border-danger/20 bg-danger-soft text-danger"
      : "border-warning/25 bg-warning-soft text-warning";
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-[13px] sm:px-6 ${cls}`}
      >
        <span>
          <b>
            Free trial: {days} day{days === 1 ? "" : "s"} remaining.
          </b>{" "}
          Ends {fmt(access.trialEndsAt)}. Arrange payment now to avoid
          interruption — activation is instant after confirmation.
        </span>
        {requestCta}
      </div>
    );
  }

  // Calm informational strip for the rest of the trial (incl. ≤7d).
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-accent-soft/60 px-4 py-2 text-[12.5px] text-accent-strong sm:px-6">
      <span>
        Free trial: <b>{days} days remaining</b> · ends {fmt(access.trialEndsAt)}
      </span>
      {requestCta}
    </div>
  );
}
