import { requireCtx } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { listBrands } from "@/server/services/brands";
import { PageHeader } from "@/components/ui";
import { NodeForm } from "../node-form";

export const metadata = { title: "New product node" };

export default async function NewNodePage({
  searchParams,
}: {
  searchParams: Promise<{ brandId?: string }>;
}) {
  const { brandId } = await searchParams;
  const ctx = await requireCtx();
  requirePermission(ctx, "nodes:write");
  const brands = await listBrands(ctx);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New product node"
        description="The more structured intelligence a node carries, the better the generated copy."
      />
      <NodeForm
        initial={{ brandId }}
        brandOptions={brands.map((b) => ({ id: b.id, name: b.name }))}
      />
    </div>
  );
}
