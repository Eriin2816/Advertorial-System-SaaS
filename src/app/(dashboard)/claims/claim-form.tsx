"use client";

import { useActionState } from "react";
import { createClaimAction, type FormState } from "./actions";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import { CLAIM_CATEGORIES } from "@/shared/types";

export function ClaimForm({
  brandOptions,
  nodeOptions,
}: {
  brandOptions: { id: string; name: string }[];
  nodeOptions: { id: string; name: string; brandName: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createClaimAction,
    undefined,
  );

  return (
    <Card>
      <CardHeader
        title="Add claim"
        description="Approved claims are the only claims the generator may use. Restricted claims are actively blocked and scanned for."
      />
      <form action={formAction} className="space-y-4 px-5 py-5">
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.success && <Alert tone="success">{state.success}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" required>
            <Select name="type" defaultValue="approved" required>
              <option value="approved">Approved — generator may use</option>
              <option value="restricted">Restricted — never allowed</option>
            </Select>
          </Field>
          <Field label="Category" required hint="sensitive categories force high risk">
            <Select name="category" defaultValue="general" required>
              {CLAIM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Brand" required>
            <Select name="brandId" defaultValue="" required>
              <option value="" disabled>
                Select brand…
              </option>
              {brandOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product node" hint="optional — blank = brand-wide">
            <Select name="productNodeId" defaultValue="">
              <option value="">Brand-wide</option>
              {nodeOptions.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.brandName} → {n.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Claim text" required>
          <Textarea name="text" rows={2} maxLength={1000} required />
        </Field>
        <Field
          label="Substantiation"
          hint="required for approved claims — where's the proof?"
        >
          <Input name="substantiation" maxLength={2000} />
        </Field>
        <Field label="Notes">
          <Input name="notes" maxLength={2000} />
        </Field>

        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner /> : "Add claim"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
