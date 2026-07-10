"use client";

import { useActionState, useState } from "react";
import {
  createExperimentAction,
  declareWinnerAction,
  startExperimentAction,
  stopExperimentAction,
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

export interface DraftOption {
  id: string;
  title: string;
  versions: { id: string; version: number }[];
}

function VariantPicker({
  prefix,
  drafts,
}: {
  prefix: "A" | "B";
  drafts: DraftOption[];
}) {
  const [draftId, setDraftId] = useState(drafts[0]?.id ?? "");
  const draft = drafts.find((d) => d.id === draftId);
  return (
    <>
      <Field label={`Variant ${prefix} — draft`} required>
        <Select
          name={`draft${prefix}`}
          value={draftId}
          onChange={(e) => setDraftId(e.target.value)}
          required
        >
          {drafts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title.length > 60 ? `${d.title.slice(0, 59)}…` : d.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={`Variant ${prefix} — version`} required>
        <Select name={`version${prefix}`} defaultValue={draft?.versions[0]?.id} required>
          {(draft?.versions ?? []).map((v) => (
            <option key={v.id} value={v.id}>
              v{v.version}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}

export function CreateExperimentForm({ drafts }: { drafts: DraftOption[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createExperimentAction,
    undefined,
  );

  return (
    <Card>
      <CardHeader
        title="New A/B experiment"
        description="Compare two draft versions on a shared assignment link. Winners are declared manually (automation is Phase 4)."
      />
      <form action={formAction} className="space-y-4 px-5 py-5">
        {state?.error && <Alert>{state.error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            <Input name="name" placeholder="Hook test: space vs. money angle" required />
          </Field>
          <Field label="Goal event" required>
            <Select name="goalEvent" defaultValue="cta_click" required>
              <option value="cta_click">CTA click</option>
              <option value="scroll_75">Read 75%+</option>
              <option value="scroll_100">Read to end</option>
            </Select>
          </Field>
        </div>
        <Field label="Hypothesis" hint="what do you expect to win, and why?">
          <Textarea name="hypothesis" rows={2} maxLength={2000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <VariantPicker prefix="A" drafts={drafts} />
          <VariantPicker prefix="B" drafts={drafts} />
          <Field label="Traffic to A (%)" hint="B gets the remainder">
            <Input
              name="weightA"
              type="number"
              min={1}
              max={99}
              defaultValue={50}
            />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending || drafts.length === 0}>
            {pending ? <Spinner /> : "Create experiment"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function ExperimentControls({
  experimentId,
  status,
}: {
  experimentId: string;
  status: string;
}) {
  const [startState, startAction, startPending] = useActionState<
    FormState,
    FormData
  >(startExperimentAction, undefined);
  const [stopState, stopAction, stopPending] = useActionState<FormState, FormData>(
    stopExperimentAction,
    undefined,
  );
  const msg = startState ?? stopState;

  return (
    <div className="flex flex-col items-end gap-1.5">
      {msg?.error && <span className="text-xs text-danger">{msg.error}</span>}
      {msg?.success && <span className="text-xs text-success">{msg.success}</span>}
      <div className="flex gap-2">
        {(status === "draft" || status === "stopped") && (
          <form action={startAction}>
            <input type="hidden" name="experimentId" value={experimentId} />
            <Button variant="accent" size="sm" type="submit" disabled={startPending}>
              {startPending ? <Spinner /> : status === "stopped" ? "Resume" : "Launch"}
            </Button>
          </form>
        )}
        {status === "running" && (
          <form action={stopAction}>
            <input type="hidden" name="experimentId" value={experimentId} />
            <Button variant="secondary" size="sm" type="submit" disabled={stopPending}>
              {stopPending ? <Spinner /> : "Stop"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function DeclareWinnerForm({
  experimentId,
  variants,
}: {
  experimentId: string;
  variants: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    declareWinnerAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3 px-5 py-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="experimentId" value={experimentId} />
      <div className="grid gap-3 sm:grid-cols-[auto_1fr_auto]">
        <Select name="variantId" required>
          {variants.map((v) => (
            <option key={v.id} value={v.id}>
              Variant {v.label}
            </option>
          ))}
        </Select>
        <Input name="note" placeholder="Why this variant wins (recorded in the audit log)" />
        <Button type="submit" variant="success" disabled={pending}>
          {pending ? <Spinner /> : "Declare winner"}
        </Button>
      </div>
    </form>
  );
}
