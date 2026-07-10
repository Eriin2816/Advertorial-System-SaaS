import { resolveCredential } from "@/server/services/integrations";
import { IntegrationError } from "@/server/lib/errors";
import { withRetry } from "@/server/lib/retry";

/**
 * Shopify Admin REST adapter (Module 4A).
 *
 * Assets API investigation (spec: "theme assets through Shopify Assets API
 * where permissions allow"): the REST Asset resource is restricted — public
 * apps lost read/write access in 2023 (custom/private apps retain it), and
 * Shopify's direction is GraphQL Admin (`themeFilesUpsert`/`themeFilesCopy`)
 * with the `write_themes` scope. Plan of record: Phase 3 publishing uses the
 * GraphQL theme-files mutations via a custom app token; Phase 2 ingestion
 * sticks to products/collections/pages, which are stable on REST.
 */

export const SHOPIFY_API_VERSION = "2025-01";

export interface ShopifyConfig {
  storeDomain: string; // your-store.myshopify.com
  accessToken: string;
}

export async function shopifyForOrg(orgId: string): Promise<ShopifyConfig | null> {
  const { credential, config } = await resolveCredential(
    orgId,
    "shopify",
    "SHOPIFY_ADMIN_TOKEN",
  );
  const storeDomain = (
    config.storeDomain ?? process.env.SHOPIFY_STORE_DOMAIN ?? ""
  )
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  if (!credential || !storeDomain) return null;
  return { storeDomain, accessToken: credential };
}

export async function shopifyGet<T>(
  cfg: ShopifyConfig,
  path: string,
  searchParams: Record<string, string> = {},
): Promise<{ body: T; linkHeader: string | null }> {
  const url = new URL(
    `https://${cfg.storeDomain}/admin/api/${SHOPIFY_API_VERSION}/${path}`,
  );
  for (const [k, v] of Object.entries(searchParams)) {
    url.searchParams.set(k, v);
  }

  return withRetry(
    `shopify.${path}`,
    async () => {
      const res = await fetch(url, {
        headers: {
          "X-Shopify-Access-Token": cfg.accessToken,
          accept: "application/json",
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 401 || res.status === 403) {
        throw new IntegrationError(
          "Shopify rejected the access token — check the Integrations page.",
          `shopify ${res.status} on ${path}`,
        );
      }
      if (res.status === 429) {
        throw new Error(`shopify rate limited on ${path}`); // retried with backoff
      }
      if (!res.ok) {
        throw new IntegrationError(
          `Shopify request failed (${res.status}).`,
          `shopify ${res.status} on ${path}`,
        );
      }
      return {
        body: (await res.json()) as T,
        linkHeader: res.headers.get("link"),
      };
    },
    { attempts: 3, retryOn: (err) => !(err instanceof IntegrationError) },
  );
}

/** Extract the next page_info cursor from Shopify's Link header. */
export function nextPageInfo(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const match = linkHeader.match(/<[^>]*[?&]page_info=([^&>]+)[^>]*>;\s*rel="next"/);
  return match ? match[1] : null;
}

/** Mutating Admin REST call (POST/PUT/DELETE) with the same auth + retry rules. */
export async function shopifyMutate<T>(
  cfg: ShopifyConfig,
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const url = `https://${cfg.storeDomain}/admin/api/${SHOPIFY_API_VERSION}/${path}`;
  return withRetry(
    `shopify.${method}.${path}`,
    async () => {
      const res = await fetch(url, {
        method,
        headers: {
          "X-Shopify-Access-Token": cfg.accessToken,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 401 || res.status === 403) {
        throw new IntegrationError(
          "Shopify rejected the access token — the app needs write_content scope for pages.",
          `shopify ${res.status} on ${method} ${path}`,
        );
      }
      if (res.status === 429) {
        throw new Error(`shopify rate limited on ${path}`);
      }
      if (res.status === 422) {
        const detail = await res.text();
        throw new IntegrationError(
          "Shopify rejected the page content.",
          `shopify 422 on ${method} ${path}: ${detail.slice(0, 300)}`,
        );
      }
      if (!res.ok) {
        throw new IntegrationError(
          `Shopify request failed (${res.status}).`,
          `shopify ${res.status} on ${method} ${path}`,
        );
      }
      if (res.status === 204 || method === "DELETE") return {} as T;
      return (await res.json()) as T;
    },
    { attempts: 3, retryOn: (err) => !(err instanceof IntegrationError) },
  );
}
