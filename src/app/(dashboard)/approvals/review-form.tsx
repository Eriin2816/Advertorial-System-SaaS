"use client";

import { useActionState, useState } from "react";
import { decideDraftAction, type FormState } from "./actions";
import { Alert, Button, Spinner, Textarea } from "@/components/ui";

export function ReviewForm({ draftId }: { draftId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    decideDraftAction,
    undefined,
  );
  const [decision, setDecision] = useState<string | null>(null);
  const needsFeedback = decision === "rejected" || decision === "revision_requested";

  return (
    <form action={formAction} className="space-y-3">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="draftId" value={draftId} />
      <input type="hidden" name="decision" value={decision ?? ""} />

      {needsFeedback && (
        <Textarea
          name="feedback"
          rows={2}
          required
          minLength={5}
          placeholder={
            decision === "rejected"
              ? "Why is this rejected? (required)"
              : "What should change? (required)"
          }
        />
      )}
      {!needsFeedback && <input type="hidden" name="feedback" value="" />}

      <div className="flex flex-wrap gap-2">
        {needsFeedback ? (
          <>
            <Button
              type="submit"
              variant={decision === "rejected" ? "danger" : "accent"}
              size="sm"
              disabled={pending}
            >
              {pending ? <Spinner /> : decision === "rejected" ? "Confirm reject" : "Send revision request"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDecision(null)}
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button
              type="submit"
              variant="success"
              size="sm"
              disabled={pending}
              onClick={() => setDecision("approved")}
            >
              {pending && decision === "approved" ? <Spinner /> : "✓ Approve"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDecision("revision_requested")}
            >
              ✎ Request revision
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setDecision("rejected")}
            >
              ✕ Reject
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
