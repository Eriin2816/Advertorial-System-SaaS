import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { listBrands } from "@/server/services/brands";
import { listProductNodes } from "@/server/services/productNodes";
import { resolveCredential } from "@/server/services/integrations";
import { FLOW_TEMPLATES } from "@/shared/schemas/advertorial";
import { PageHeader, EmptyState, Button } from "@/components/ui";
import Link from "next/link";
import { GeneratorForm, type GeneratorData } from "./generator-form";

export const metadata = { title: "Generator" };

const FLOW_LABELS: Record<string, string> = {
  hook_retain_sell_demo: "Hook → Retain → Sell → Demo",
  classic_advertorial: "Classic advertorial",
  listicle: "Listicle",
  problem_solution: "Problem → Solution",
  review_comparison: "Review / comparison",
};

export default async function GeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ nodeId?: string }>;
}) {
  const { nodeId } = await searchParams;
  const ctx = await requireCtx();
  if (!hasPermission(ctx.role, "drafts:generate")) {
    return (
      <div>
        <PageHeader
          title="Advertorial Generator"
          description="Claim-safe advertorial copy from your brand and node intelligence."
        />
        <EmptyState
          title="You don't have access to the generator"
          description="Generating drafts requires the strategist, admin, or super admin role. Ask a workspace admin if you need access."
        />
      </div>
    );
  }

  const [brands, nodes, anthropic] = await Promise.all([
    listBrands(ctx),
    listProductNodes(ctx),
    resolveCredential(ctx.orgId, "anthropic", "ANTHROPIC_API_KEY"),
  ]);

  if (brands.length === 0 || nodes.length === 0) {
    return (
      <div>
        <PageHeader
          title="Advertorial Generator"
          description="Claim-safe advertorial copy from your brand and node intelligence."
        />
        <EmptyState
          title="Set up a brand and product node first"
          description="The generator builds copy from brand voice, compliance rules, approved claims, and node intelligence."
          action={
            <Link href={brands.length === 0 ? "/brands/new" : "/product-nodes/new"}>
              <Button>
                {brands.length === 0 ? "Create brand" : "Create product node"}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const data: GeneratorData = {
    brands: brands
      .filter((b) => b.status === "active")
      .map((b) => ({
        id: b.id,
        name: b.name,
        personas: b.targetPersonas.map((p) => p.name),
      })),
    nodes: nodes
      .filter(({ node }) => node.status === "active")
      .map(({ node }) => ({
        id: node.id,
        name: node.name,
        brandId: node.brandId,
        personas: node.personas.map((p) => p.name),
        angles: node.angles.map((a) => a.name),
        offers: node.offers.map((o) => o.name),
      })),
    flowTemplates: Object.keys(FLOW_TEMPLATES).map((key) => ({
      key,
      label: FLOW_LABELS[key] ?? key,
    })),
    anthropicConfigured: Boolean(anthropic.credential),
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Advertorial Generator"
        description="Structured, claim-safe advertorial copy. Every draft is validated against the claims library and scanned for compliance before it can be reviewed."
      />
      <GeneratorForm data={data} initialNodeId={nodeId} />
    </div>
  );
}
