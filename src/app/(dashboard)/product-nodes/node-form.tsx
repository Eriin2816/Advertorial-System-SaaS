"use client";

import { useActionState } from "react";
import {
  createNodeAction,
  updateNodeAction,
  type FormState,
} from "./actions";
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

export interface NodeFormValues {
  nodeId?: string;
  brandId?: string;
  name?: string;
  description?: string;
  priceRange?: string;
  specsText?: string;
  objectionsText?: string;
  proofPointsText?: string;
  anglesText?: string;
  offersText?: string;
  researchNotes?: string;
}

export function NodeForm({
  initial,
  brandOptions,
}: {
  initial?: NodeFormValues;
  brandOptions: { id: string; name: string }[];
}) {
  const isEdit = Boolean(initial?.nodeId);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    isEdit ? updateNodeAction : createNodeAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <Alert>{state.error}</Alert>}
      {isEdit && <input type="hidden" name="nodeId" value={initial!.nodeId} />}

      <Card>
        <CardHeader title="Node" description="Product or category under a brand." />
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label="Brand" required>
            {isEdit ? (
              <>
                <input type="hidden" name="brandId" value={initial!.brandId} />
                <Input
                  disabled
                  value={
                    brandOptions.find((b) => b.id === initial!.brandId)?.name ??
                    ""
                  }
                />
              </>
            ) : (
              <Select name="brandId" defaultValue={initial?.brandId ?? ""} required>
                <option value="" disabled>
                  Select brand…
                </option>
                {brandOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Node name" required>
            <Input
              name="name"
              defaultValue={initial?.name}
              placeholder="Dumbbells"
              required
              maxLength={120}
            />
          </Field>
          <Field label="Price range">
            <Input
              name="priceRange"
              defaultValue={initial?.priceRange}
              placeholder="$99–$399 (confirm before publish)"
            />
          </Field>
        </div>
        <div className="px-5 pb-5">
          <Field label="Description">
            <Textarea
              name="description"
              defaultValue={initial?.description}
              rows={3}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Sales intelligence"
          description="One item per line, fields separated by | — this feeds the generator."
        />
        <div className="grid gap-4 px-5 py-5">
          <Field label="Specs" hint="key | value">
            <Textarea
              name="specsText"
              defaultValue={initial?.specsText}
              rows={3}
              className="font-mono text-[13px]"
              placeholder="weightRange | 5–52.5 lb per hand"
            />
          </Field>
          <Field label="Objections" hint="objection | response">
            <Textarea
              name="objectionsText"
              defaultValue={initial?.objectionsText}
              rows={3}
              className="font-mono text-[13px]"
              placeholder="Too expensive | Compare against a full rack + gym fees"
            />
          </Field>
          <Field
            label="Proof points"
            hint="claim | source | verified(yes/no) — unverified proof is never used as fact"
          >
            <Textarea
              name="proofPointsText"
              defaultValue={initial?.proofPointsText}
              rows={3}
              className="font-mono text-[13px]"
              placeholder="4.7★ average across 2,100 reviews | Shopify reviews export | yes"
            />
          </Field>
          <Field label="Angles" hint="name | description">
            <Textarea
              name="anglesText"
              defaultValue={initial?.anglesText}
              rows={3}
              className="font-mono text-[13px]"
              placeholder="Replace the rack | One pair replaces a full rack — space & money"
            />
          </Field>
          <Field label="Offers" hint="name | structure | guarantee">
            <Textarea
              name="offersText"
              defaultValue={initial?.offersText}
              rows={3}
              className="font-mono text-[13px]"
              placeholder="Bundle | dumbbells + stand at 15% off | 30-day trial"
            />
          </Field>
          <Field label="Research notes">
            <Textarea
              name="researchNotes"
              defaultValue={initial?.researchNotes}
              rows={4}
            />
          </Field>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner /> : isEdit ? "Save changes" : "Create node"}
        </Button>
      </div>
    </form>
  );
}
