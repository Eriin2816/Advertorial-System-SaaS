"use client";

import { useActionState } from "react";
import {
  inviteMemberAction,
  requestFullAccessAction,
  updateApproverRolesAction,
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
  Textarea,
} from "@/components/ui";
import { MEMBER_ROLES } from "@/shared/types";
import { CONFIGURABLE_APPROVER_ROLES } from "@/shared/approvals";

export function RequestFullAccessForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    requestFullAccessAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <Field
        label="Note for our team"
        hint="optional — e.g. preferred contact time or billing details"
      >
        <Textarea
          name="note"
          rows={2}
          maxLength={2000}
          placeholder="We'd like to continue after the trial…"
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="accent" disabled={pending}>
          {pending ? <Spinner /> : "Request Full Access"}
        </Button>
      </div>
    </form>
  );
}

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

export function ApproverRolesForm({ current }: { current: string[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateApproverRolesAction,
    undefined,
  );
  const set = new Set(current);
  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <p className="text-[13px] text-muted">
        Choose which roles can approve, reject, or request revisions on drafts.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex min-h-[40px] items-center gap-2.5 rounded-lg border border-line bg-sunken/50 px-3 py-2 text-sm text-muted">
          <input type="checkbox" checked disabled className="h-4 w-4" />
          <span>
            super admin <span className="text-faint">— always</span>
          </span>
        </label>
        {CONFIGURABLE_APPROVER_ROLES.map((r) => (
          <label
            key={r}
            className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-ink-soft hover:bg-sunken/40"
          >
            <input
              type="checkbox"
              name="roles"
              value={r}
              defaultChecked={set.has(r)}
              className="h-4 w-4"
              style={{ accentColor: "var(--color-accent)" }}
            />
            <span>{r.replaceAll("_", " ")}</span>
          </label>
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner /> : "Save approvers"}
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
