"use client";

import { useActionState } from "react";
import {
  inviteMemberAction,
  updateProfileAction,
  type FormState,
} from "./actions";
import {
  Alert,
  Button,
  Field,
  Input,
  Select,
  Spinner,
} from "@/components/ui";
import { MEMBER_ROLES } from "@/shared/types";

export function ProfileForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateProfileAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <Field label="Display name">
        <Input name="name" defaultValue={name} required maxLength={120} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner /> : "Save"}
        </Button>
      </div>
    </form>
  );
}

export function InviteForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    inviteMemberAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && (
        <Alert tone="success">
          {state.success}
          {state.inviteUrl && (
            <code className="mt-1.5 block break-all rounded bg-white/60 px-2 py-1 font-mono text-[11px]">
              {state.inviteUrl}
            </code>
          )}
        </Alert>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <Input
          type="email"
          name="email"
          placeholder="teammate@company.com"
          required
        />
        <Select name="role" defaultValue="strategist">
          {MEMBER_ROLES.filter((r) => r !== "super_admin").map((r) => (
            <option key={r} value={r}>
              {r.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner /> : "Invite"}
        </Button>
      </div>
    </form>
  );
}
