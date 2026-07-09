import { requireCtx } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/permissions";
import { PageHeader } from "@/components/ui";
import { BrandForm } from "../brand-form";

export const metadata = { title: "New brand" };

export default async function NewBrandPage() {
  const ctx = await requireCtx();
  requirePermission(ctx, "brands:write");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New brand"
        description="Voice and compliance rules feed directly into the generation engine."
      />
      <BrandForm />
    </div>
  );
}
