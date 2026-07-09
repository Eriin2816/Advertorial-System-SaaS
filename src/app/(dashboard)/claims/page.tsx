import { requireCtx } from "@/server/auth/session";
import { listClaims } from "@/server/services/claims";
import { listBrands } from "@/server/services/brands";
import { listProductNodes } from "@/server/services/productNodes";
import { hasPermission } from "@/server/auth/permissions";
import {
  Badge,
  Button,
  PageHeader,
  RiskBadge,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { ClaimForm } from "./claim-form";
import { archiveClaimAction } from "./actions";

export const metadata = { title: "Claims Library" };

export default async function ClaimsPage() {
  const ctx = await requireCtx();
  const [claims, brands, nodes] = await Promise.all([
    listClaims(ctx),
    listBrands(ctx),
    listProductNodes(ctx),
  ]);
  const canWrite = hasPermission(ctx.role, "claims:write");

  return (
    <div>
      <PageHeader
        title="Claims Library"
        description="The compliance backbone: the generator may only use approved claims, and restricted claims are scanned for in every output."
      />

      <div className="space-y-6">
        {canWrite && (
          <ClaimForm
            brandOptions={brands.map((b) => ({ id: b.id, name: b.name }))}
            nodeOptions={nodes.map(({ node, brandName }) => ({
              id: node.id,
              name: node.name,
              brandName,
            }))}
          />
        )}

        <Table>
          <THead
            cols={["Claim", "Type", "Category", "Risk", "Substantiation", ""]}
          />
          <tbody>
            {claims.length === 0 && (
              <TRow>
                <TCell className="text-center text-muted" colSpan={6}>
                  No claims yet.
                </TCell>
              </TRow>
            )}
            {claims.map(({ claim, brandName }) => (
              <TRow key={claim.id}>
                <TCell>
                  <div className="max-w-md text-sm text-ink">{claim.text}</div>
                  <div className="mt-0.5 text-xs text-faint">{brandName}</div>
                </TCell>
                <TCell>
                  <Badge tone={claim.type === "approved" ? "success" : "danger"}>
                    {claim.type}
                  </Badge>
                </TCell>
                <TCell className="text-muted">
                  {claim.category.replaceAll("_", " ")}
                </TCell>
                <TCell>
                  <RiskBadge level={claim.riskLevel} />
                </TCell>
                <TCell className="max-w-xs text-xs text-muted">
                  {claim.substantiation ?? "—"}
                </TCell>
                <TCell className="text-right">
                  {canWrite && (
                    <form action={archiveClaimAction}>
                      <input type="hidden" name="claimId" value={claim.id} />
                      <Button variant="ghost" size="sm" type="submit">
                        Archive
                      </Button>
                    </form>
                  )}
                </TCell>
              </TRow>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
}
