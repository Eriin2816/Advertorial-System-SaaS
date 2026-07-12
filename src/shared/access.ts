/**
 * Organization access model — shared, client-safe constants and types.
 *
 * Commercial flow: 14-day free trial → payment handled OUTSIDE AdvertsAI →
 * a platform admin manually activates full access. There is no subscription
 * billing anywhere in the product.
 *
 * `access_status` (stored) is the coarse, persisted state; the fine-grained
 * display state (TRIAL_ACTIVE / TRIAL_EXPIRING / TRIAL_EXPIRED / FULL_ACCESS /
 * SUSPENDED) is derived server-side from UTC timestamps — never trust a
 * client-side countdown for access decisions.
 */

export const TRIAL_DURATION_DAYS = 14;

/** Days remaining at or below which a trial is presented as "expiring". */
export const TRIAL_EXPIRING_THRESHOLD_DAYS = 3;

export const ORG_ACCESS_STATUSES = ["trial", "full_access", "suspended"] as const;
export type OrgAccessStatus = (typeof ORG_ACCESS_STATUSES)[number];

export const ACCESS_STATES = [
  "TRIAL_ACTIVE",
  "TRIAL_EXPIRING",
  "TRIAL_EXPIRED",
  "FULL_ACCESS",
  "SUSPENDED",
] as const;
export type AccessState = (typeof ACCESS_STATES)[number];

export const TRIAL_NOTIFICATION_TYPES = [
  "trial_started",
  "trial_7_days",
  "trial_3_days",
  "trial_1_day",
  "trial_expired",
  "full_access_activated",
] as const;
export type TrialNotificationType = (typeof TRIAL_NOTIFICATION_TYPES)[number];

export const FULL_ACCESS_REQUEST_STATUSES = [
  "requested",
  "contacted",
  "payment_pending",
  "completed",
  "declined",
] as const;
export type FullAccessRequestStatus =
  (typeof FULL_ACCESS_REQUEST_STATUSES)[number];

/** Serializable access snapshot used by UI (banner, settings, admin). */
export interface OrgAccessInfo {
  status: OrgAccessStatus;
  state: AccessState;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  /** Whole days remaining (ceil), never negative; null when not on trial. */
  daysRemaining: number | null;
  fullAccessActivatedAt: string | null;
  suspendedAt: string | null;
}
