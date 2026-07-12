"use client";

import { useActionState, useState } from "react";
import { decideDraftAction, type FormState } from "./actions";
import { Alert, Button, Spinner, Textarea } from "@/components/ui";

export function ReviewForm({ draftId }: { draftId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    decideDraftAction,
    undefined,
  );
  // Reject/revision need feedback first; approve submits directly.
  // The decision travels on the submit button's name/value (submitter is
  // included in FormData — no state race with hidden inputs).
  const [feedbackFor, setFeedbackFor] = useState<
    "rejected" | "revision_requested" | null
  >(null);

  return (
    <form action={formAction} className="space-y-3">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="draftId" value={draftId} />

      {feedbackFor ? (
        <Textarea
          name="feedback"
          rows={2}
          required
          minLength={5}
          placeholder={
            feedbackFor === "rejected"
              ? "Why is this rejected? (required)"
              : "What should change? (required)"
          }
        />
      ) : (
        <Textarea
          name="feedback"
          rows={2}
          maxLength={500}
          placeholder="Add an optional note before approving (recorded on the decision)…"
        />
      )}

      {/* Stacked full-width decision buttons on phones; inline row at sm+ */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {feedbackFor ? (
          <>
            <Button
              type="submit"
              name="decision"
              value={feedbackFor}
              variant={feedbackFor === "rejected" ? "danger" : "accent"}
              disabled={pending}
            >
              {pending ? (
                <Spinner />
              ) : feedbackFor === "rejected" ? (
                "Confirm reject"
              ) : (
                "Send revision request"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setFeedbackFor(null)}
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button
              type="submit"
              name="decision"
              value="approved"
              variant="success"
              disabled={pending}
            >
              {pending ? <Spinner /> : "✓ Approve"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFeedbackFor("revision_requested")}
            >
              ✎ Request revision
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => setFeedbackFor("rejected")}
            >
              ✕ Reject
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
