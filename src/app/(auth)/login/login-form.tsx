"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "../actions";
import { Alert, Button, Field, Input, Spinner } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    loginAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Email" required>
        <Input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
        />
      </Field>
      <Field label="Password" required>
        <Input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••••"
          required
        />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Spinner /> : "Sign in"}
      </Button>
    </form>
  );
}
