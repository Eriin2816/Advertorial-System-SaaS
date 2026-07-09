import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listProductNodes } from "@/server/services/productNodes";
import { hasPermission } from "@/server/auth/permissions";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { Icon } from "@/components/icons";

export const metadata = { title: "Product Nodes" };

export default async function ProductNodesPage() {
  const ctx = await requireCtx();
  const nodes = await listProductNodes(ctx);
  const canWrite = hasPermission(ctx.role, "nodes:write");

  return (
    <div>
      <PageHeader
        title="Product Nodes"
        description="Product/category nodes hold the sales intelligence the generator draws from."
        actions={
          canWrite ? (
            <Link href="/product-nodes/new">
              <Button>
                <Icon name="plus" className="h-3.5 w-3.5" />
                New node
              </Button>
            </Link>
          ) : undefined
        }
      />

      {nodes.length === 0 ? (
        <EmptyState
          title="No product nodes yet"
          description="Create a node under a brand — e.g. LifePro → Dumbbells."
          action={
            canWrite ? (
              <Link href="/product-nodes/new">
                <Button>Create node</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <THead cols={["Node", "Brand", "Angles", "Proof", "Status", ""]} />
          <tbody>
            {nodes.map(({ node, brandName }) => (
              <TRow key={node.id}>
                <TCell>
                  <Link
                    href={`/product-nodes/${node.id}`}
                    className="font-medium text-ink hover:text-accent-strong"
                  >
                    {node.name}
                  </Link>
                  <div className="mt-0.5 line-clamp-1 text-xs text-faint">
                    {node.description}
                  </div>
                </TCell>
                <TCell className="text-muted">{brandName}</TCell>
                <TCell>
                  <Badge tone="blue">{node.angles.length}</Badge>
                </TCell>
                <TCell>
                  <Badge
                    tone={
                      node.proofPoints.some((p) => !p.verified)
                        ? "warning"
                        : "success"
                    }
                  >
                    {node.proofPoints.filter((p) => p.verified).length}/
                    {node.proofPoints.length} verified
                  </Badge>
                </TCell>
                <TCell>
                  <Badge tone={node.status === "active" ? "success" : "neutral"}>
                    {node.status}
                  </Badge>
                </TCell>
                <TCell className="text-right">
                  <Link
                    href={`/generator?nodeId=${node.id}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-strong hover:underline"
                  >
                    <Icon name="sparkle" className="h-3.5 w-3.5" />
                    Generate
                  </Link>
                </TCell>
              </TRow>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
