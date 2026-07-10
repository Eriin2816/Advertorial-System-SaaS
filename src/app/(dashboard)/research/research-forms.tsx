"use client";

import { useActionState, useState } from "react";
import {
  createTrainingItemAction,
  updatePerformanceAction,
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
import { TRAINING_ITEM_TYPES } from "@/shared/types";

export function TrainingItemForm({
  brandOptions,
  nodeOptions,
}: {
  brandOptions: { id: string; name: string }[];
  nodeOptions: { id: string; name: string; brandId: string; brandName: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createTrainingItemAction,
    undefined,
  );
  const [brandId, setBrandId] = useState(brandOptions[0]?.id ?? "");
  const nodes = nodeOptions.filter((n) => n.brandId === brandId);

  return (
    <Card>
      <CardHeader
        title="Add training item"
        description="Approved items are injected into generation as winning examples. Performance scores are human-entered only."
      />
      <form action={formAction} className="space-y-4 px-5 py-5">
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.success && <Alert tone="success">{state.success}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Brand" required>
            <Select
              name="brandId"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              required
            >
              {brandOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product node" hint="blank = brand-wide">
            <Select name="productNodeId" defaultValue="">
              <option value="">Brand-wide</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Type" required>
            <Select name="type" defaultValue="hook" required>
              {TRAINING_ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Performance score" hint="0–100, only if measured">
            <Input name="performanceScore" inputMode="numeric" placeholder="—" />
          </Field>
        </div>

        <Field label="Content" required>
          <Textarea name="content" rows={2} required maxLength={4000} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Source reference" hint="page URL, campaign, etc.">
            <Input name="sourceRef" maxLength={500} />
          </Field>
          <Field label="Performance note">
            <Input name="performanceNote" maxLength={1000} placeholder="e.g. 4.1% CVR over 30 days" />
          </Field>
        </div>
        <Field label="Compliance notes">
          <Input name="complianceNotes" maxLength={1000} />
        </Field>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[13px] text-ink-soft">
            <input
              type="checkbox"
              name="isInternalWinner"
              value="1"
              className="h-4 w-4 rounded border-line-strong accent-[#0891b2]"
            />
            This is a proven internal winner
          </label>
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner /> : "Add candidate"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function PerformanceEditor({
  itemId,
  score,
  note,
}: {
  itemId: string;
  score: number | null;
  note: string | null;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updatePerformanceAction,
    undefined,
  );
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-left text-xs text-accent-strong hover:underline"
      >
        {score != null ? `${score}/100${note ? ` — ${note}` : ""}` : "add score"}
      </button>
    );
  }
  return (
    <form action={formAction} className="flex items-center gap-1.5">
      {state?.error && <span className="text-xs text-danger">{state.error}</span>}
      <input type="hidden" name="itemId" value={itemId} />
      <Input
        name="performanceScore"
        defaultValue={score ?? ""}
        placeholder="0–100"
        className="!h-7 w-16 text-xs"
      />
      <Input
        name="performanceNote"
        defaultValue={note ?? ""}
        placeholder="note"
        className="!h-7 w-32 text-xs"
      />
      <Button size="sm" type="submit" disabled={pending} className="!h-7">
        {pending ? <Spinner /> : "Save"}
      </Button>
    </form>
  );
}
