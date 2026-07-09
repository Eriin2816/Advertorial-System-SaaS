import { ComingSoon } from "@/components/dashboard/coming-soon";

export const metadata = { title: "Shopify Publishing" };

export default function ShopifyPage() {
  return (
    <ComingSoon
      title="Shopify Publishing"
      description="Draft page creation, theme/section preparation, and deployment with rollback."
      phase="Phase 2–3"
      icon="shopify"
      planned={[
        "Shopify Admin API data ingestion (products, collections, pages)",
        "Theme asset / template / section investigation via Assets API",
        "Draft landing page creation with preview links",
        "Publish approval gate, rollback plan, and deployment logs",
      ]}
    />
  );
}
