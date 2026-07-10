import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVariantForRender } from "@/server/services/experiments";
import { NotFoundError } from "@/server/lib/errors";
import { AdvertorialView } from "../../../advertorial-view";

export const metadata: Metadata = {
  title: "Advertorial",
  robots: { index: false, follow: false },
};

/**
 * Renders one experiment variant. Reached via the assignment redirect
 * (/preview/x/[token]); fires variant_assigned once per visitor, and tags
 * every event with the variantId for the comparison table.
 */
export default async function ExperimentVariantPage({
  params,
}: {
  params: Promise<{ token: string; label: string }>;
}) {
  const { token, label } = await params;

  let data;
  try {
    data = await getVariantForRender(token, label);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { experiment, variant, version, brandName, brandId, productNodeId, trackingKey } =
    data;

  return (
    <AdvertorialView
      content={version.content}
      brandName={brandName}
      bannerText={`DRAFT PREVIEW · experiment “${experiment.name}” · variant ${variant.label} · not published`}
      publishedDate={version.createdAt}
      analytics={
        trackingKey
          ? {
              trackingKey,
              draftId: variant.draftId,
              brandId,
              productNodeId,
              variantId: variant.id,
              assignedOnceEvent: "variant_assigned",
            }
          : null
      }
    />
  );
}
