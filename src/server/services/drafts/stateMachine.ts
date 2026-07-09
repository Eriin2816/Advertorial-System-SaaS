import type { DraftStatus } from "@/shared/types";
import { ValidationError } from "@/server/lib/errors";

/**
 * The single authority for draft status transitions.
 * MVP rule enforced structurally: there is NO path to `published` that does
 * not pass through a human `approved` decision.
 */
const TRANSITIONS: Record<DraftStatus, DraftStatus[]> = {
  draft_generated: ["sent_for_review", "archived"],
  sent_for_review: ["approved", "rejected", "revision_requested", "archived"],
  approved: ["approved_for_design", "archived"],
  rejected: ["revised", "archived"],
  revision_requested: ["revised", "archived"],
  revised: ["sent_for_review", "archived"],
  approved_for_design: ["sent_to_design", "archived"],
  sent_to_design: ["ready_for_shopify", "archived"],
  ready_for_shopify: ["published", "archived"],
  published: ["archived"],
  archived: [],
};

export function canTransition(from: DraftStatus, to: DraftStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: DraftStatus, to: DraftStatus): void {
  if (!canTransition(from, to)) {
    throw new ValidationError(
      `Can't move a draft from "${from.replaceAll("_", " ")}" to "${to.replaceAll("_", " ")}".`,
    );
  }
}
