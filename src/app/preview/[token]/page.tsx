import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPreviewByToken } from "@/server/services/preview";
import { NotFoundError } from "@/server/lib/errors";
import { AdvertorialView } from "../advertorial-view";

export const metadata: Metadata = {
  title: "Advertorial preview",
  robots: { index: false, follow: false },
};

/**
 * Public, tokenized advertorial preview (Module: preview-ready pages).
 * Reviewers see the draft as a real landing page — no login required.
 * Instrumented with the org's analytics key: view, scroll depth, cta_click.
 */
export default async function PreviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let data;
  try {
    data = await getPreviewByToken(token);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { draft, version, brandName, trackingKey } = data;

  return (
    <AdvertorialView
      content={version.content}
      brandName={brandName}
      bannerText={`DRAFT PREVIEW · v${version.version} · not published — shared for review`}
      publishedDate={version.createdAt}
      analytics={
        trackingKey
          ? {
              trackingKey,
              draftId: draft.id,
              brandId: draft.brandId,
              productNodeId: draft.productNodeId,
            }
          : null
      }
    />
  );
}
