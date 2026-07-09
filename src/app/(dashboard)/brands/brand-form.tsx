"use client";

import { useActionState } from "react";
import {
  createBrandAction,
  updateBrandAction,
  type FormState,
} from "./actions";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Spinner,
  Textarea,
} from "@/components/ui";

export interface BrandFormValues {
  brandId?: string;
  name?: string;
  website?: string;
  shopifyStoreUrl?: string;
  brandVoice?: string;
  complianceRules?: string;
  personasText?: string;
  competitorsText?: string;
}

export function BrandForm({ initial }: { initial?: BrandFormValues }) {
  const isEdit = Boolean(initial?.brandId);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    isEdit ? updateBrandAction : createBrandAction,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <Alert>{state.error}</Alert>}
      {isEdit && <input type="hidden" name="brandId" value={initial!.brandId} />}

      <Card>
        <CardHeader
          title="Identity"
          description="Core brand information and store links."
        />
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label="Brand name" required>
            <Input
              name="name"
              defaultValue={initial?.name}
              placeholder="LifePro"
              required
              maxLength={120}
            />
          </Field>
          <Field label="Website">
            <Input
              name="website"
              type="url"
              defaultValue={initial?.website}
              placeholder="https://…"
            />
          </Field>
          <Field label="Shopify store URL" hint="credentials live in Integrations">
            <Input
              name="shopifyStoreUrl"
              defaultValue={initial?.shopifyStoreUrl}
              placeholder="https://store.myshopify.com"
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Voice & compliance"
          description="Injected into every generation prompt for this brand."
        />
        <div className="grid gap-4 px-5 py-5">
          <Field label="Brand voice" hint="tone, style, audience, what to avoid">
            <Textarea
              name="brandVoice"
              defaultValue={initial?.brandVoice}
              rows={5}
              placeholder={"Energetic but trustworthy…\nShort sentences, no jargon…"}
            />
          </Field>
          <Field
            label="Compliance rules"
            hint="hard rules the generator must obey — changes are audit-logged"
          >
            <Textarea
              name="complianceRules"
              defaultValue={initial?.complianceRules}
              rows={5}
              placeholder={"No medical claims.\nNo weight-loss guarantees.…"}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Personas & competitors"
          description="One per line. Separate fields with a vertical bar |"
        />
        <div className="grid gap-4 px-5 py-5">
          <Field
            label="Target personas"
            hint="Name | description | pain point; pain point"
          >
            <Textarea
              name="personasText"
              defaultValue={initial?.personasText}
              rows={4}
              className="font-mono text-[13px]"
              placeholder="Busy Professional | 28–45, time-poor | No time for gym; clutter-averse"
            />
          </Field>
          <Field label="Competitors" hint="Name | url | notes">
            <Textarea
              name="competitorsText"
              defaultValue={initial?.competitorsText}
              rows={4}
              className="font-mono text-[13px]"
              placeholder="Bowflex | https://www.bowflex.com | strong on financing offers"
            />
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        {isEdit && !pending && state === undefined && (
          <span className="text-[13px] text-muted">Saved changes apply immediately.</span>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner /> : isEdit ? "Save changes" : "Create brand"}
        </Button>
      </div>
    </form>
  );
}
