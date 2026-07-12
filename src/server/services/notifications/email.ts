import type { TrialNotificationType } from "@/shared/access";

/**
 * Trial email notifications — DEFERRED (documented interface only).
 *
 * AdvertsAI currently has no email provider (no Resend/SendGrid/SES/SMTP
 * dependency or credentials). Per the trial spec, in-app notifications are
 * implemented now and this interface is the seam where email delivery plugs
 * in later WITHOUT touching the scheduler or the idempotency model:
 *
 *   1. Add a provider SDK + `EMAIL_PROVIDER_API_KEY` env var.
 *   2. Implement `sendTrialEmail` against it (one template per milestone).
 *   3. In `processTrialMilestones`, record a second notification row with
 *      channel "email" (the UNIQUE(org, type, channel) constraint keeps email
 *      sends idempotent exactly like in-app records) and call this function.
 *
 * Until then this is a no-op that reports itself as skipped — it never
 * pretends an email was sent.
 */

export const EMAIL_ENABLED = false as const;

export interface TrialEmailInput {
  to: string;
  orgName: string;
  type: TrialNotificationType;
  daysRemaining: number | null;
  trialEndsAt: string | null;
}

export async function sendTrialEmail(
  input: TrialEmailInput,
): Promise<{ sent: false; reason: string }> {
  void input; // interface only — no provider wired yet
  return { sent: false, reason: "No email provider configured (deferred)." };
}
