"use client";

import { useActionState, useState } from "react";
import { sendToFigmaAction, type FormState } from "./actions";
import { Button, Input, Spinner } from "@/components/ui";

export function FigmaSend({
  draftId,
  defaultFileKey,
  configured,
}: {
  draftId: string;
  defaultFileKey: string;
  configured: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    sendToFigmaAction,
    undefined,
  );
  const [open, setOpen] = useState(false);

  if (!configured) return null;
  if (!open) {
    return (
      <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(true)}>
        Send to Figma
      </Button>
    );
  }
  return (
    <form action={formAction} className="flex flex-col items-end gap-1.5">
      {state?.error && (
        <span className="max-w-xs text-right text-xs text-danger">{state.error}</span>
      )}
      {state?.success && (
        <span className="max-w-xs text-right text-xs text-success">{state.success}</span>
      )}
      <div className="flex items-center gap-1.5">
        <input type="hidden" name="draftId" value={draftId} />
        <Input
          name="fileKey"
          defaultValue={defaultFileKey}
          placeholder="Figma file key"
          className="!h-8 w-44 text-xs"
        />
        <Button size="sm" variant="secondary" type="submit" disabled={pending}>
          {pending ? <Spinner /> : "Post handoff"}
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>
          ✕
        </Button>
      </div>
    </form>
  );
}
