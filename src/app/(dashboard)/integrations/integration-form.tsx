"use client";

import { useActionState } from "react";
import { saveIntegrationAction, type FormState } from "./actions";
import { Alert, Button, Field, Input, Spinner } from "@/components/ui";

export interface IntegrationFormProps {
  provider: string;
  credentialLabel: string;
  credentialPlaceholder: string;
  credentialsHint: string | null;
  configFields: { key: string; label: string; placeholder: string; value: string }[];
  disabled?: boolean;
}

export function IntegrationForm(props: IntegrationFormProps) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveIntegrationAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="provider" value={props.provider} />

      <Field
        label={props.credentialLabel}
        hint={
          props.credentialsHint
            ? `currently set: ${props.credentialsHint} — leave blank to keep`
            : "stored encrypted (AES-256-GCM), never shown again"
        }
      >
        <Input
          type="password"
          name="credentials"
          placeholder={props.credentialPlaceholder}
          autoComplete="off"
          disabled={props.disabled}
        />
      </Field>

      {props.configFields.map((f) => (
        <Field key={f.key} label={f.label}>
          <Input
            name={`config_${f.key}`}
            defaultValue={f.value}
            placeholder={f.placeholder}
            disabled={props.disabled}
          />
        </Field>
      ))}

      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={pending || props.disabled}>
          {pending ? <Spinner /> : "Save"}
        </Button>
      </div>
    </form>
  );
}
