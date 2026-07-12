import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { decryptSecret, encryptSecret, secretHint } from "@/server/lib/crypto";
import { NotFoundError } from "@/server/lib/errors";

type Provider = "slack" | "anthropic" | "shopify" | "figma" | "foreplay" | "openpanel";

export async function listIntegrations(ctx: AuthCtx) {
  requirePermission(ctx, "integrations:manage");
  return db
    .select({
      id: schema.integrationSettings.id,
      provider: schema.integrationSettings.provider,
      config: schema.integrationSettings.config,
      credentialsHint: schema.integrationSettings.credentialsHint,
      status: schema.integrationSettings.status,
      lastVerifiedAt: schema.integrationSettings.lastVerifiedAt,
      updatedAt: schema.integrationSettings.updatedAt,
    })
    .from(schema.integrationSettings)
    .where(eq(schema.integrationSettings.orgId, ctx.orgId));
}

export async function upsertIntegration(
  ctx: AuthCtx,
  provider: Provider,
  input: { config: Record<string, string>; credentials?: string },
) {
  requirePermission(ctx, "integrations:manage");
  await requireActiveOrgAccess(ctx.orgId);

  const values: Partial<typeof schema.integrationSettings.$inferInsert> = {
    config: input.config,
  };
  if (input.credentials) {
    values.encryptedCredentials = encryptSecret(input.credentials);
    values.credentialsHint = secretHint(input.credentials);
    values.status = "active";
  }

  const existing = await db
    .select({ id: schema.integrationSettings.id })
    .from(schema.integrationSettings)
    .where(
      and(
        eq(schema.integrationSettings.orgId, ctx.orgId),
        eq(schema.integrationSettings.provider, provider),
      ),
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(schema.integrationSettings)
      .set(values)
      .where(eq(schema.integrationSettings.id, existing[0].id));
  } else {
    await db.insert(schema.integrationSettings).values({
      orgId: ctx.orgId,
      provider,
      config: input.config,
      encryptedCredentials: values.encryptedCredentials ?? null,
      credentialsHint: values.credentialsHint ?? null,
      status: input.credentials ? "active" : "unconfigured",
      createdBy: ctx.userId,
    });
  }

  await audit(ctx, "integration.credentials_updated", {
    entityType: "integration",
    metadata: {
      provider,
      credentialsChanged: Boolean(input.credentials),
      configKeys: Object.keys(input.config),
    },
  });
}

/**
 * Server-side credential resolution: org-stored (encrypted) first,
 * env-var platform fallback second. Never exposed to the client.
 */
export async function resolveCredential(
  orgId: string,
  provider: Provider,
  envFallback?: string,
): Promise<{ credential: string | null; config: Record<string, string> }> {
  const rows = await db
    .select({
      encryptedCredentials: schema.integrationSettings.encryptedCredentials,
      config: schema.integrationSettings.config,
      status: schema.integrationSettings.status,
    })
    .from(schema.integrationSettings)
    .where(
      and(
        eq(schema.integrationSettings.orgId, orgId),
        eq(schema.integrationSettings.provider, provider),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (row?.encryptedCredentials && row.status === "active") {
    return {
      credential: decryptSecret(row.encryptedCredentials),
      config: row.config,
    };
  }
  const fromEnv = envFallback ? (process.env[envFallback] ?? null) : null;
  return { credential: fromEnv, config: row?.config ?? {} };
}

export async function markIntegrationVerified(orgId: string, provider: Provider) {
  const rows = await db
    .select({ id: schema.integrationSettings.id })
    .from(schema.integrationSettings)
    .where(
      and(
        eq(schema.integrationSettings.orgId, orgId),
        eq(schema.integrationSettings.provider, provider),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Integration not found.");
  await db
    .update(schema.integrationSettings)
    .set({ lastVerifiedAt: new Date() })
    .where(eq(schema.integrationSettings.id, rows[0].id));
}
