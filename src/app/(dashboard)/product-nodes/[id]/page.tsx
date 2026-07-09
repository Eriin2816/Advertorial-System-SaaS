import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { getProductNode } from "@/server/services/productNodes";
import { getBrand } from "@/server/services/brands";
import { hasPermission } from "@/server/auth/permissions";
import {
  anglesToText,
  objectionsToText,
  offersToText,
  proofPointsToText,
  specsToText,
} from "@/shared/schemas/inputs";
import { Button, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icons";
import { NodeForm } from "../node-form";
import { archiveNodeAction } from "../actions";

export const metadata = { title: "Product node" };

export default async function NodeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireCtx();
  const node = await getProductNode(ctx, id);
  const brand = await getBrand(ctx, node.brandId);
  const canWrite = hasPermission(ctx.role, "nodes:write");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={`${brand.name} → ${node.name}`}
        description="Sales intelligence for this node feeds every generation."
        actions={
          <div className="flex items-center gap-2">
            <Link href={`/generator?nodeId=${node.id}`}>
              <Button variant="accent" size="sm">
                <Icon name="sparkle" className="h-3.5 w-3.5" />
                Generate advertorial
              </Button>
            </Link>
            {canWrite && (
              <form action={archiveNodeAction}>
                <input type="hidden" name="nodeId" value={node.id} />
                <Button variant="danger" size="sm" type="submit">
                  Archive
                </Button>
              </form>
            )}
          </div>
        }
      />

      {canWrite ? (
        <NodeForm
          initial={{
            nodeId: node.id,
            brandId: node.brandId,
            name: node.name,
            description: node.description,
            priceRange: node.productData.priceRange ?? "",
            specsText: specsToText(node.productData.specs ?? {}),
            objectionsText: objectionsToText(node.objections),
            proofPointsText: proofPointsToText(node.proofPoints),
            anglesText: anglesToText(node.angles),
            offersText: offersToText(node.offers),
            researchNotes: node.researchNotes,
          }}
          brandOptions={[{ id: brand.id, name: brand.name }]}
        />
      ) : (
        <p className="text-sm text-muted">
          You have read-only access to this node.
        </p>
      )}
    </div>
  );
}
