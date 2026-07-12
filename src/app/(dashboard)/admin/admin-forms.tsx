"use client";

import { useActionState } from "react";
import {
  activateFullAccessAction,
  extendTrialAction,
  restoreOrgAction,
  setTrialEndDateAction,
  suspendOrgAction,
  type FormState,
} from "./actions";
import {
  Alert,
  Button,
  Field,
  Input,
  Spinner,
  Textarea,
} from "@/components/ui";

function Feedback({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <>
      {state.error && <Alert>{state.error}</Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
    </>
  );
}

export function ExtendTrialForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    extendTrialAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      <input type="hidden" name="orgId" value={orgId} />
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <Field label="Extend by (days)" required>
          <Input
            type="number"
            name="days"
            min={1}
            max={90}
            defaultValue={7}
            required
          />
        </Field>
        <Field label="Reason" required hint="audit-logged">
          <Input
            name="reason"
            placeholder="e.g. evaluation extended after demo call"
            required
            maxLength={1000}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="secondary" disabled={pending}>
          {pending ? <Spinner /> : "Extend trial"}
        </Button>
      </div>
    </form>
  );
}

export function SetEndDateForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    setTrialEndDateAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      <input type="hidden" name="orgId" value={orgId} />
      <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
        <Field label="Custom end date (UTC)" required>
          <Input type="datetime-local" name="endsAt" required />
        </Field>
        <Field label="Reason" required hint="audit-logged">
          <Input
            name="reason"
            placeholder="e.g. agreed pilot runs until end of month"
            required
            maxLength={1000}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="secondary" disabled={pending}>
          {pending ? <Spinner /> : "Set end date"}
        </Button>
      </div>
    </form>
  );
}

export function ActivateFullAccessForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    activateFullAccessAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      <input type="hidden" name="orgId" value={orgId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="External payment / invoice reference"
          hint="safe reference only — never card data"
        >
          <Input
            name="paymentReference"
            placeholder="e.g. INV-2026-014 / bank ref"
            maxLength={500}
          />
        </Field>
        <Field label="Internal note" hint="optional">
          <Input name="note" placeholder="e.g. paid via wire on Jul 15" maxLength={2000} />
        </Field>
      </div>
      <label className="flex items-start gap-2.5 text-[13px] text-ink-soft">
        <input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4" required />
        <span>
          I verified the external payment and want to activate{" "}
          <b>full access</b> for this organization. All features are restored
          immediately; existing integrations keep working without reconnection.
        </span>
      </label>
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="success" disabled={pending}>
          {pending ? <Spinner /> : "Activate full access"}
        </Button>
      </div>
    </form>
  );
}

export function SuspendForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    suspendOrgAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      <input type="hidden" name="orgId" value={orgId} />
      <Field label="Suspension reason" required hint="audit-logged">
        <Textarea
          name="reason"
          rows={2}
          required
          maxLength={1000}
          placeholder="e.g. chargeback under review"
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="danger" disabled={pending}>
          {pending ? <Spinner /> : "Suspend access"}
        </Button>
      </div>
    </form>
  );
}

export function RestoreForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    restoreOrgAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-2">
      <Feedback state={state} />
      <input type="hidden" name="orgId" value={orgId} />
      <Button type="submit" size="sm" variant="success" disabled={pending}>
        {pending ? <Spinner /> : "Restore access"}
      </Button>
    </form>
  );
}
