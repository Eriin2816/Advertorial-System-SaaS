import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { listBrands } from "@/server/services/brands";
import { hasPermission } from "@/server/auth/permissions";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icons";

export const metadata = { title: "Brands" };

export default async function BrandsPage() {
  const ctx = await requireCtx();
  const brands = await listBrands(ctx);
  const canWrite = hasPermission(ctx.role, "brands:write");

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Each brand is a node carrying voice, compliance rules, personas, and competitors."
        actions={
          canWrite ? (
            <Link href="/brands/new">
              <Button>
                <Icon name="plus" className="h-3.5 w-3.5" />
                New brand
              </Button>
            </Link>
          ) : undefined
        }
      />

      {brands.length === 0 ? (
        <EmptyState
          title="No brands yet"
          description="Create your first brand to start building product nodes and generating advertorials."
          action={
            canWrite ? (
              <Link href="/brands/new">
                <Button>Create brand</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {brands.map((b) => (
            <Link key={b.id} href={`/brands/${b.id}`} className="group">
              <Card className="h-full px-5 py-4 transition-shadow group-hover:shadow-pop">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary font-display text-base font-bold text-white">
                      {b.name.slice(0, 1)}
                    </div>
                    <div>
                      <div className="font-display text-[15px] font-semibold text-ink group-hover:text-primary">
                        {b.name}
                      </div>
                      <div className="text-xs text-faint">{b.website ?? "—"}</div>
                    </div>
                  </div>
                  {b.status === "archived" && <Badge>archived</Badge>}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {b.targetPersonas.slice(0, 3).map((p) => (
                    <Badge key={p.name} tone="blue">
                      {p.name}
                    </Badge>
                  ))}
                  {b.competitorList.length > 0 && (
                    <Badge tone="neutral">
                      {b.competitorList.length} competitors
                    </Badge>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
