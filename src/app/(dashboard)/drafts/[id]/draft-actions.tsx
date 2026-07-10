"use client";

import { useActionState, useState } from "react";
import {
  regenerateAction,
  sendForReviewAction,
  transitionDraftAction,
  type FormState,
} from "../actions";
import { Alert, Button, Card, Field, Spinner, Textarea } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { DraftStatus } from "@/shared/types";

export function DraftActions({
  draftId,
  status,
  canSendForReview,
  canRegenerate,
  canArchive,
}: {
  draftId: string;
  status: DraftStatus;
  canSendForReview: boolean;
  canRegenerate: boolean;
  canArchive: boolean;
}) {
  const [sendState, sendAction, sendPending] = useActionState<FormState, FormData>(
    sendForReviewAction,
    undefined,
  );
  const [regenState, regenAction, regenPending] = useActionState<
    FormState,
    FormData
  >(regenerateAction, undefined);
  const [archiveState, archiveAction, archivePending] = useActionState<
    FormState,
    FormData
  >(transitionDraftAction, undefined);
  const [showRegen, setShowRegen] = useState(false);

  const messages = [sendState, regenState, archiveState].filter(Boolean);
  const canRegenNow =
    canRegenerate &&
    ["draft_generated", "rejected", "revision_requested"].includes(status);
  const canSendNow =
    canSendForReview && ["draft_generated", "revised"].includes(status);

  return (
    <Card className="p-4">
      <div className="space-y-3">
        {messages.map((m, i) => (
          <Alert key={i} tone={m?.error ? "danger" : "success"}>
            {m?.error ?? m?.success}
          </Alert>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          {canSendNow && (
            <form action={sendAction}>
              <input type="hidden" name="draftId" value={draftId} />
              <Button type="submit" disabled={sendPending}>
                {sendPending ? <Spinner /> : <Icon name="slack" className="h-4 w-4" />}
                Send for review
              </Button>
            </form>
          )}

          {canRegenNow && (
            <Button
              variant="secondary"
              onClick={() => setShowRegen((v) => !v)}
              type="button"
            >
              <Icon name="sparkle" className="h-3.5 w-3.5" />
              {status === "draft_generated" ? "Regenerate" : "Generate revision"}
            </Button>
          )}

          {canArchive && status !== "archived" && (
            <form action={archiveAction}>
              <input type="hidden" name="draftId" value={draftId} />
              <input type="hidden" name="to" value="archived" />
              <Button variant="ghost" type="submit" disabled={archivePending}>
                Archive
              </Button>
            </form>
          )}
        </div>

        {showRegen && canRegenNow && (
          <form action={regenAction} className="space-y-3 rounded-lg bg-sunken/60 p-3">
            <input type="hidden" name="draftId" value={draftId} />
            <Field
              label="Revision reason"
              required
              hint="stored on the new version and fed back to Claude"
            >
              <Textarea
                name="reason"
                rows={3}
                required
                minLength={5}
                placeholder="What should change in the next version?"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setShowRegen(false)}
              >
                Cancel
              </Button>
              <Button variant="accent" type="submit" disabled={regenPending}>
                {regenPending ? <Spinner /> : "Generate new version"}
              </Button>
            </div>
            {regenPending && (
              <p className="text-[13px] text-muted">
                Claude is rewriting — this can take a minute…
              </p>
            )}
          </form>
        )}
      </div>
    </Card>
  );
}

/** Design-queue transitions (approved → approved_for_design → sent_to_design). */
export function DesignTransition({
  draftId,
  to,
  label,
}: {
  draftId: string;
  to: DraftStatus;
  label: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    transitionDraftAction,
    undefined,
  );
  return (
    <form action={action} className="inline-flex flex-col items-end gap-1">
      {state?.error && <span className="text-xs text-danger">{state.error}</span>}
      <input type="hidden" name="draftId" value={draftId} />
      <input type="hidden" name="to" value={to} />
      <Button size="sm" variant="secondary" type="submit" disabled={pending}>
        {pending ? <Spinner /> : label}
      </Button>
    </form>
  );
}
