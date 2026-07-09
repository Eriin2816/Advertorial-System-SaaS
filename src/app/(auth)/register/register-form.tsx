"use client";

import { useActionState } from "react";
import { registerAction, type FormState } from "../actions";
import { Alert, Button, Field, Input, Spinner } from "@/components/ui";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    registerAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <Field label="Workspace name" required hint="e.g. The Lab">
        <Input name="orgName" placeholder="The Lab" required maxLength={120} />
      </Field>
      <Field label="Your name" required>
        <Input name="name" autoComplete="name" placeholder="Jane Doe" required />
      </Field>
      <Field label="Email" required>
        <Input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
        />
      </Field>
      <Field label="Password" required hint="min. 10 characters">
        <Input
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Spinner /> : "Create workspace"}
      </Button>
    </form>
  );
}
