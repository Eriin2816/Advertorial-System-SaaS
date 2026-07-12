"use client";

import { useActionState } from "react";
import {
  analyzeAction,
  capturePageAction,
  importAnalysisAction,
  monitorNowAction,
  pasteTextAction,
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
import { Icon } from "@/components/icons";

export function CaptureForm({
  brandOptions,
  competitorSuggestions,
}: {
  brandOptions: { id: string; name: string }[];
  competitorSuggestions: { name: string; url: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    capturePageAction,
    undefined,
  );
  const multiBrand = brandOptions.length > 1;

  return (
    <Card>
      <CardHeader
        title="Capture a competitor page"
        description="Fetches the public page and extracts readable copy. Bot-protected pages fall back to manual paste."
      />
      <form action={formAction} className="space-y-4 px-5 py-5">
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.success && <Alert tone="success">{state.success}</Alert>}
        <div
          className={`grid gap-4 ${multiBrand ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
        >
          {multiBrand ? (
            <Field label="Brand" required>
              <Select
                name="brandId"
                defaultValue={brandOptions[0]?.id ?? ""}
                required
              >
                {brandOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <input
              type="hidden"
              name="brandId"
              value={brandOptions[0]?.id ?? ""}
            />
          )}
          <Field label="Competitor" required>
            <Input
              name="competitorName"
              list="competitor-names"
              placeholder="Bowflex"
              required
              maxLength={120}
            />
            <datalist id="competitor-names">
              {competitorSuggestions.map((c) => (
                <option key={c.name} value={c.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Page URL" required>
            <Input
              name="url"
              type="url"
              placeholder="https://competitor.com/landing-page"
              required
            />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner /> : "Capture page"}
          </Button>
          {pending && (
            <span className="ml-3 self-center text-[13px] text-muted">
              Fetching and extracting…
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}

export function PasteTextForm({ snapshotId }: { snapshotId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    pasteTextAction,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-3">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.success && <Alert tone="success">{state.success}</Alert>}
      <input type="hidden" name="snapshotId" value={snapshotId} />
      <Field
        label="Paste the page text"
        hint="open the page in your browser, select all, copy, paste here"
      >
        <Textarea name="text" rows={8} required minLength={200} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner /> : "Save text"}
        </Button>
      </div>
    </form>
  );
}

export function AnalyzeButton({
  snapshotId,
  reanalyze,
}: {
  snapshotId: string;
  reanalyze?: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    analyzeAction,
    undefined,
  );
  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      {state?.error && <span className="text-xs text-danger">{state.error}</span>}
      <input type="hidden" name="snapshotId" value={snapshotId} />
      <Button variant="accent" size="sm" type="submit" disabled={pending}>
        {pending ? <Spinner /> : <Icon name="sparkle" className="h-3.5 w-3.5" />}
        {pending ? "Analyzing…" : reanalyze ? "Re-analyze" : "Analyze with Claude"}
      </Button>
    </form>
  );
}

export function ImportAnalysisButton({ snapshotId }: { snapshotId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    importAnalysisAction,
    undefined,
  );
  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      {state?.error && <span className="text-xs text-danger">{state.error}</span>}
      {state?.success && (
        <span className="text-xs text-success">{state.success}</span>
      )}
      <input type="hidden" name="snapshotId" value={snapshotId} />
      <Button variant="secondary" size="sm" type="submit" disabled={pending}>
        {pending ? <Spinner /> : "Import to Research Library"}
      </Button>
    </form>
  );
}

export function MonitorNowButton({
  brandId,
  brandName,
}: {
  brandId: string;
  brandName: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    monitorNowAction,
    undefined,
  );
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      {state?.error && (
        <span className="max-w-xs text-right text-xs text-danger">{state.error}</span>
      )}
      {state?.success && (
        <span className="max-w-xs text-right text-xs text-success">
          {state.success}
        </span>
      )}
      <input type="hidden" name="brandId" value={brandId} />
      <Button size="sm" variant="secondary" type="submit" disabled={pending}>
        {pending ? <Spinner /> : `Monitor ${brandName} now`}
      </Button>
    </form>
  );
}
