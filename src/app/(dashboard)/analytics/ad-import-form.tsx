"use client";

import { useActionState } from "react";
import { importAdMetricsAction, type FormState } from "./actions";
import {
  Alert,
  Button,
  Field,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";

const CSV_EXAMPLE = `campaign,date_start,date_end,spend,impressions,clicks,conversions,revenue
Dumbbells Q3 broad,2026-07-01,2026-07-07,1250.50,84000,2100,63,5670.00`;

export function AdImportForm({
  brandOptions,
}: {
  brandOptions: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    importAdMetricsAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Brand" required>
          <Select name="brandId" defaultValue={brandOptions[0]?.id ?? ""} required>
            {brandOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Source" required>
          <Select name="source" defaultValue="manual" required>
            <option value="manual">Manual</option>
            <option value="meta">Meta (exported)</option>
            <option value="google">Google (exported)</option>
          </Select>
        </Field>
      </div>
      <Field
        label="CSV rows"
        hint="campaign,date_start,date_end,spend,impressions,clicks,conversions[,revenue][,ad_ref][,notes]"
      >
        <Textarea
          name="csv"
          rows={4}
          required
          className="font-mono text-[12px]"
          placeholder={CSV_EXAMPLE}
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner /> : "Import"}
        </Button>
      </div>
    </form>
  );
}
