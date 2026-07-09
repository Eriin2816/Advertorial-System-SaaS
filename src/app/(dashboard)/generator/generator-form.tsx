"use client";

import { useActionState, useMemo, useState } from "react";
import { generateAction, type FormState } from "./actions";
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
import { PAGE_TYPES } from "@/shared/types";

export interface GeneratorData {
  brands: {
    id: string;
    name: string;
    personas: string[];
  }[];
  nodes: {
    id: string;
    name: string;
    brandId: string;
    personas: string[];
    angles: string[];
    offers: string[];
  }[];
  flowTemplates: { key: string; label: string }[];
  anthropicConfigured: boolean;
}

export function GeneratorForm({
  data,
  initialNodeId,
}: {
  data: GeneratorData;
  initialNodeId?: string;
}) {
  const initialNode = data.nodes.find((n) => n.id === initialNodeId);
  const [brandId, setBrandId] = useState(initialNode?.brandId ?? data.brands[0]?.id ?? "");
  const [nodeId, setNodeId] = useState(initialNode?.id ?? "");
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    generateAction,
    undefined,
  );

  const nodes = useMemo(
    () => data.nodes.filter((n) => n.brandId === brandId),
    [data.nodes, brandId],
  );
  const node = data.nodes.find((n) => n.id === nodeId);
  const brand = data.brands.find((b) => b.id === brandId);
  const personas = [...new Set([...(brand?.personas ?? []), ...(node?.personas ?? [])])];

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <Alert>{state.error}</Alert>}
      {!data.anthropicConfigured && (
        <Alert tone="warning">
          Claude API isn&apos;t configured yet — set <code>ANTHROPIC_API_KEY</code>{" "}
          or add a key in Integrations. Generation will fail until then.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="What are we selling?"
          description="Brand voice, compliance rules, approved claims, and node intelligence are injected automatically."
        />
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label="Brand" required>
            <Select
              name="brandId"
              value={brandId}
              onChange={(e) => {
                setBrandId(e.target.value);
                setNodeId("");
              }}
              required
            >
              {data.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product node" required>
            <Select
              name="productNodeId"
              value={nodeId}
              onChange={(e) => setNodeId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select node…
              </option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Target persona" required>
            <Input
              name="persona"
              list="persona-options"
              placeholder={personas[0] ?? "e.g. Busy Professional"}
              defaultValue={personas[0] ?? ""}
              required
            />
            <datalist id="persona-options">
              {personas.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </Field>
          <Field label="Page type" required>
            <Select name="pageType" defaultValue="advertorial" required>
              {PAGE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Page flow" required>
            <Select name="flowTemplate" defaultValue="hook_retain_sell_demo" required>
              {data.flowTemplates.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Angle" hint="optional — blank lets Claude pick from the node's angles">
            <Input
              name="angle"
              list="angle-options"
              placeholder={node?.angles[0] ?? "e.g. Replace the rack"}
            />
            <datalist id="angle-options">
              {(node?.angles ?? []).map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </Field>
          <Field label="Offer" hint="optional">
            <Input
              name="offer"
              list="offer-options"
              placeholder={node?.offers[0] ?? ""}
            />
            <datalist id="offer-options">
              {(node?.offers ?? []).map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Delivery parameters" />
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Length">
            <Select name="desiredLength" defaultValue="medium">
              <option value="short">Short (~600–900 words)</option>
              <option value="medium">Medium (~1000–1600)</option>
              <option value="long">Long (~1800–2800)</option>
            </Select>
          </Field>
          <Field label="Funnel stage">
            <Select name="funnelStage" defaultValue="cold">
              <option value="cold">Cold</option>
              <option value="warm">Warm</option>
              <option value="hot">Hot</option>
            </Select>
          </Field>
          <Field label="Traffic source">
            <Select name="trafficSource" defaultValue="paid_social">
              <option value="paid_social">Paid social</option>
              <option value="paid_search">Paid search</option>
              <option value="native">Native ads</option>
              <option value="email">Email</option>
              <option value="organic">Organic</option>
            </Select>
          </Field>
          <Field label="Objective">
            <Select name="performanceObjective" defaultValue="maximize conversion rate">
              <option value="maximize conversion rate">Conversion rate</option>
              <option value="maximize add-to-cart rate">Add-to-cart</option>
              <option value="maximize click-through to product page">Click-through</option>
              <option value="maximize email capture">Email capture</option>
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 px-5 pb-5">
          <Field label="Tone" hint="optional override">
            <Input
              name="tone"
              placeholder="confident, direct-response, trustworthy"
            />
          </Field>
          <Field label="Additional instructions" hint="optional">
            <Textarea
              name="additionalInstructions"
              rows={3}
              placeholder="Anything specific this draft must include or avoid…"
            />
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        {pending && (
          <span className="text-[13px] text-muted">
            Claude is writing — this can take a minute…
          </span>
        )}
        <Button type="submit" variant="accent" disabled={pending || !nodeId}>
          {pending ? <Spinner /> : <Icon name="sparkle" className="h-4 w-4" />}
          {pending ? "Generating" : "Generate advertorial"}
        </Button>
      </div>
    </form>
  );
}
