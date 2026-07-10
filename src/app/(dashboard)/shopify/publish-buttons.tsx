"use client";

import { useActionState } from "react";
import {
  createDraftPageAction,
  publishPageAction,
  unpublishPageAction,
  type FormState,
} from "./actions";
import { Alert, Button, Spinner } from "@/components/ui";

export function CreateDraftPageButton({ draftId }: { draftId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createDraftPageAction,
    undefined,
  );
  return (
    <form action={formAction} className="flex flex-col items-end gap-1.5">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="draftId" value={draftId} />
      <Button size="sm" type="submit" disabled={pending}>
        {pending ? <Spinner /> : "Create hidden Shopify page"}
      </Button>
    </form>
  );
}

export function PublishControls({
  pageRecordId,
  status,
}: {
  pageRecordId: string;
  status: string;
}) {
  const [pubState, pubAction, pubPending] = useActionState<FormState, FormData>(
    publishPageAction,
    undefined,
  );
  const [unpubState, unpubAction, unpubPending] = useActionState<
    FormState,
    FormData
  >(unpublishPageAction, undefined);
  const msg = pubState ?? unpubState;

  return (
    <div className="flex flex-col items-end gap-1.5">
      {msg?.error && <span className="max-w-xs text-right text-xs text-danger">{msg.error}</span>}
      {msg?.success && (
        <span className="max-w-xs break-all text-right text-xs text-success">
          {msg.success}
        </span>
      )}
      <div className="flex gap-2">
        {(status === "draft_created" || status === "unpublished") && (
          <form action={pubAction}>
            <input type="hidden" name="pageRecordId" value={pageRecordId} />
            <Button size="sm" variant="success" type="submit" disabled={pubPending}>
              {pubPending ? <Spinner /> : "Publish"}
            </Button>
          </form>
        )}
        {status === "published" && (
          <form action={unpubAction}>
            <input type="hidden" name="pageRecordId" value={pageRecordId} />
            <Button size="sm" variant="danger" type="submit" disabled={unpubPending}>
              {unpubPending ? <Spinner /> : "Unpublish (rollback)"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
