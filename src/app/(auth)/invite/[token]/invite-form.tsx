"use client";

import { useActionState } from "react";
import { acceptInviteAction, type FormState } from "../../actions";
import { Alert, Button, Field, Input, Spinner } from "@/components/ui";

export function InviteForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    acceptInviteAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="token" value={token} />
      <Field label="Your name" required>
        <Input name="name" autoComplete="name" placeholder="Jane Doe" required />
      </Field>
      <Field label="Choose a password" required hint="min. 10 characters">
        <Input
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Spinner /> : "Join workspace"}
      </Button>
    </form>
  );
}
