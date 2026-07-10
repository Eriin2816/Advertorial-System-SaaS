"use client";

import { useActionState } from "react";
import Link from "next/link";
import { syncShopifyAction, type FormState } from "./shopify-actions";
import { Alert, Badge, Button, Card, CardHeader, Spinner } from "@/components/ui";

export interface ShopifyProductRow {
  id: string;
  title: string;
  handle: string;
  productStatus: string | null;
  priceMin: string | null;
  priceMax: string | null;
  syncedAt: string;
}

export function ShopifySection({
  brandId,
  configured,
  products,
}: {
  brandId: string;
  configured: boolean;
  products: ShopifyProductRow[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    syncShopifyAction,
    undefined,
  );

  return (
    <Card>
      <CardHeader
        title="Shopify products"
        description={
          configured
            ? "Synced from the Admin API into the local cache (Module 4A)."
            : "Configure a store domain + Admin token in Integrations to sync."
        }
        actions={
          configured ? (
            <form action={formAction}>
              <input type="hidden" name="brandId" value={brandId} />
              <Button size="sm" type="submit" disabled={pending}>
                {pending ? <Spinner /> : products.length ? "Re-sync" : "Sync now"}
              </Button>
            </form>
          ) : (
            <Link
              href="/integrations"
              className="text-[13px] font-medium text-accent-strong hover:underline"
            >
              Configure →
            </Link>
          )
        }
      />
      {(state?.error || state?.success) && (
        <div className="px-5 pt-3">
          <Alert tone={state.error ? "danger" : "success"}>
            {state.error ?? state.success}
          </Alert>
        </div>
      )}
      {products.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-muted">
          {configured
            ? "No products synced yet."
            : "Nothing here until Shopify is configured."}
        </p>
      ) : (
        <ul className="max-h-80 divide-y divide-line/70 overflow-y-auto">
          {products.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink">{p.title}</div>
                <div className="font-mono text-xs text-faint">/{p.handle}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {p.priceMin && (
                  <span className="text-xs tabular-nums text-muted">
                    ${p.priceMin}
                    {p.priceMax && p.priceMax !== p.priceMin ? `–$${p.priceMax}` : ""}
                  </span>
                )}
                <Badge tone={p.productStatus === "active" ? "success" : "neutral"}>
                  {p.productStatus ?? "?"}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
