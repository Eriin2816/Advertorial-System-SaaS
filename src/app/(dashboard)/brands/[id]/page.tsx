import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { getBrand } from "@/server/services/brands";
import { listProductNodes } from "@/server/services/productNodes";
import { listClaims } from "@/server/services/claims";
import { listShopifyProducts } from "@/server/services/shopify";
import { shopifyForOrg } from "@/server/integrations/shopify/client";
import { hasPermission } from "@/server/auth/permissions";
import { ShopifySection } from "../shopify-section";
import {
  personasToText,
  competitorsToText,
} from "@/shared/schemas/inputs";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  PageHeader,
  RiskBadge,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { BrandForm } from "../brand-form";
import { archiveBrandAction } from "../actions";

export const metadata = { title: "Brand" };

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireCtx();
  const brand = await getBrand(ctx, id);
  const nodes = await listProductNodes(ctx, id);
  const claims = await listClaims(ctx, { brandId: id });
  const canWrite = hasPermission(ctx.role, "brands:write");
  const [shopifyProducts, shopifyCfg] = await Promise.all([
    listShopifyProducts(ctx, id),
    shopifyForOrg(ctx.orgId),
  ]);

  const approved = claims.filter((c) => c.claim.type === "approved");
  const restricted = claims.filter((c) => c.claim.type === "restricted");

  return (
    <div>
      <PageHeader
        title={brand.name}
        description={brand.website ?? undefined}
        actions={
          canWrite ? (
            <form action={archiveBrandAction}>
              <input type="hidden" name="brandId" value={brand.id} />
              <Button variant="danger" size="sm" type="submit">
                Archive brand
              </Button>
            </form>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {canWrite ? (
            <BrandForm
              initial={{
                brandId: brand.id,
                name: brand.name,
                website: brand.website ?? "",
                shopifyStoreUrl: brand.shopifyStoreUrl ?? "",
                brandVoice: brand.brandVoice,
                complianceRules: brand.complianceRules,
                personasText: personasToText(brand.targetPersonas),
                competitorsText: competitorsToText(brand.competitorList),
              }}
            />
          ) : (
            <Card>
              <CardHeader title="Brand voice" />
              <p className="whitespace-pre-wrap px-5 py-4 text-sm text-ink-soft">
                {brand.brandVoice || "—"}
              </p>
              <CardHeader title="Compliance rules" />
              <p className="whitespace-pre-wrap px-5 py-4 text-sm text-ink-soft">
                {brand.complianceRules || "—"}
              </p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="font-display text-[15px] font-semibold text-ink">
                Product nodes
              </h2>
              {canWrite && (
                <Link
                  href={`/product-nodes/new?brandId=${brand.id}`}
                  className="text-[13px] font-medium text-accent-strong hover:underline"
                >
                  + Add node
                </Link>
              )}
            </div>
            {nodes.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted">
                No product nodes yet.
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {nodes.map(({ node }) => (
                  <li key={node.id}>
                    <Link
                      href={`/product-nodes/${node.id}`}
                      className="flex items-center justify-between px-5 py-3 hover:bg-sunken/40"
                    >
                      <span className="text-sm font-medium text-ink">
                        {node.name}
                      </span>
                      <Icon name="arrowRight" className="h-3.5 w-3.5 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <ShopifySection
            brandId={brand.id}
            configured={Boolean(shopifyCfg)}
            products={shopifyProducts.map((p) => ({
              id: p.id,
              title: p.title,
              handle: p.handle,
              productStatus: p.productStatus,
              priceMin: p.priceMin,
              priceMax: p.priceMax,
              syncedAt: p.syncedAt.toISOString(),
            }))}
          />

          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="font-display text-[15px] font-semibold text-ink">
                Claims
              </h2>
              <Link
                href="/claims"
                className="text-[13px] font-medium text-accent-strong hover:underline"
              >
                Library
              </Link>
            </div>
            <div className="space-y-3 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Approved</span>
                <Badge tone="success">{approved.length}</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Restricted</span>
                <Badge tone="danger">{restricted.length}</Badge>
              </div>
              {restricted.slice(0, 3).map(({ claim }) => (
                <div
                  key={claim.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-sunken/60 px-3 py-2"
                >
                  <span className="text-[13px] text-ink-soft">{claim.text}</span>
                  <RiskBadge level={claim.riskLevel} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
