import { and, eq } from "drizzle-orm";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getBrand } from "@/server/services/brands";
import { getProductNode } from "@/server/services/productNodes";
import { getApprovedExamples } from "@/server/services/training";
import { assertTransition } from "@/server/services/drafts/stateMachine";
import {
  anthropicClientForOrg,
  DEFAULT_MODEL,
} from "@/server/integrations/anthropic/client";
import {
  AdvertorialContentSchema,
  type AdvertorialContent,
  type GenerationInputs,
} from "@/shared/schemas/advertorial";
import {
  buildSystemPrompt,
  buildUserPrompt,
  PROMPT_VERSION,
} from "./prompts/advertorialV1";
import { scanCompliance } from "./compliance";
import { renderMarkdownPreview } from "./preview";
import { IntegrationError, NotFoundError } from "@/server/lib/errors";
import { logger } from "@/server/lib/logger";

const MAX_OUTPUT_TOKENS = 16000;

async function loadClaims(ctx: AuthCtx, brandId: string, nodeId: string) {
  const all = await db
    .select()
    .from(schema.claims)
    .where(
      and(
        eq(schema.claims.orgId, ctx.orgId),
        eq(schema.claims.brandId, brandId),
        eq(schema.claims.status, "active"),
      ),
    );
  // Node-scoped claims + brand-wide claims apply; other nodes' claims don't.
  const relevant = all.filter(
    (c) => !c.productNodeId || c.productNodeId === nodeId,
  );
  return {
    approved: relevant.filter((c) => c.type === "approved"),
    restricted: relevant.filter((c) => c.type === "restricted"),
  };
}

async function callClaude(args: {
  ctx: AuthCtx;
  system: string;
  user: string;
}): Promise<{
  content: AdvertorialContent;
  model: string;
  inputTokens: number;
  outputTokens: number;
}> {
  const client = await anthropicClientForOrg(args.ctx.orgId);

  const messages: { role: "user"; content: string }[] = [
    { role: "user", content: args.user },
  ];

  // One structured attempt + one repair retry on validation failure.
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await client.messages.parse({
      model: DEFAULT_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: args.system,
      thinking: { type: "adaptive" },
      output_config: { format: zodOutputFormat(AdvertorialContentSchema) },
      messages:
        attempt === 0
          ? messages
          : [
              ...messages,
              {
                role: "user",
                content: `Your previous output failed validation: ${lastError}\nRegenerate the full advertorial, fixing these issues.`,
              },
            ],
    });

    if (response.stop_reason === "refusal") {
      throw new IntegrationError(
        "The model declined this generation request. Adjust the inputs and try again.",
      );
    }
    if (response.stop_reason === "max_tokens") {
      lastError = "Output was truncated (too long). Produce a tighter draft within limits.";
      logger.warn("generation truncated, retrying", { attempt });
      continue;
    }
    if (response.parsed_output) {
      return {
        content: response.parsed_output,
        model: response.model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };
    }
    lastError = "Output did not match the required schema.";
    logger.warn("generation schema validation failed, retrying", { attempt });
  }

  throw new IntegrationError(
    "Generation failed validation twice. No draft was saved — try again or simplify the inputs.",
    lastError,
  );
}

export async function generateDraft(ctx: AuthCtx, inputs: GenerationInputs) {
  requirePermission(ctx, "drafts:generate");
  await requireActiveOrgAccess(ctx.orgId);

  const brand = await getBrand(ctx, inputs.brandId);
  const node = await getProductNode(ctx, inputs.productNodeId);
  if (node.brandId !== brand.id) {
    throw new NotFoundError("Product node does not belong to that brand.");
  }
  const { approved, restricted } = await loadClaims(ctx, brand.id, node.id);
  const examples = await getApprovedExamples(ctx.orgId, brand.id, node.id);
  const inputsWithExamples: GenerationInputs = {
    ...inputs,
    trainingItemIds: examples.map((e) => e.id),
  };

  const system = buildSystemPrompt(brand);
  const user = buildUserPrompt({
    brand,
    node,
    approvedClaims: approved,
    restrictedClaims: restricted,
    inputs: inputsWithExamples,
    trainingExamples: examples,
  });

  const result = await callClaude({ ctx, system, user });
  const complianceFlags = scanCompliance(result.content, approved, restricted);
  const markdownPreview = renderMarkdownPreview(result.content);

  const [draft] = await db
    .insert(schema.advertorialDrafts)
    .values({
      orgId: ctx.orgId,
      brandId: brand.id,
      productNodeId: node.id,
      title: result.content.title,
      status: "draft_generated",
      pageType: inputs.pageType,
      flowTemplate: inputs.flowTemplate,
      persona: inputs.persona,
      angle: result.content.mainAngle,
      offer: inputs.offer,
      currentVersion: 1,
      createdBy: ctx.userId,
    })
    .returning();

  await db.insert(schema.draftVersions).values({
    orgId: ctx.orgId,
    draftId: draft.id,
    version: 1,
    content: result.content,
    markdownPreview,
    generationInputs: inputsWithExamples,
    model: `${result.model} (${PROMPT_VERSION})`,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    complianceFlags,
    createdBy: ctx.userId,
  });

  await audit(ctx, "draft.generated", {
    entityType: "draft",
    entityId: draft.id,
    metadata: {
      brand: brand.name,
      node: node.name,
      pageType: inputs.pageType,
      complianceFlagCount: complianceFlags.length,
      outputTokens: result.outputTokens,
    },
  });

  return draft;
}

/** Regenerate a new version of an existing draft (requires a revision reason). */
export async function regenerateDraft(
  ctx: AuthCtx,
  draftId: string,
  revisionReason: string,
) {
  requirePermission(ctx, "drafts:generate");
  await requireActiveOrgAccess(ctx.orgId);

  const drafts = await db
    .select()
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.id, draftId),
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  const draft = drafts[0];
  if (!draft) throw new NotFoundError("Draft not found.");

  // Regeneration produces a "revised" draft; validate the transition up front.
  if (draft.status !== "draft_generated") {
    assertTransition(draft.status, "revised");
  }

  const versions = await db
    .select()
    .from(schema.draftVersions)
    .where(eq(schema.draftVersions.draftId, draftId))
    .orderBy(schema.draftVersions.version);
  const latest = versions[versions.length - 1];
  if (!latest) throw new NotFoundError("Draft has no versions.");

  // Collect reviewer feedback history for context.
  const feedbackRows = await db
    .select({ feedback: schema.approvals.feedback, decision: schema.approvals.decision })
    .from(schema.approvals)
    .where(eq(schema.approvals.draftId, draftId));
  const feedbackHistory = feedbackRows
    .filter((f) => f.feedback)
    .map((f) => `- (${f.decision}) ${f.feedback}`)
    .join("\n");

  const brand = await getBrand(ctx, draft.brandId);
  const node = await getProductNode(ctx, draft.productNodeId);
  const { approved, restricted } = await loadClaims(ctx, brand.id, node.id);
  const examples = await getApprovedExamples(ctx.orgId, brand.id, node.id);

  const inputs: GenerationInputs = {
    ...latest.generationInputs,
    revisionReason,
    trainingItemIds: examples.map((e) => e.id),
  };

  const system = buildSystemPrompt(brand);
  const user = buildUserPrompt({
    brand,
    node,
    approvedClaims: approved,
    restrictedClaims: restricted,
    inputs,
    trainingExamples: examples,
    previousFeedback: feedbackHistory || undefined,
  });

  const result = await callClaude({ ctx, system, user });
  const complianceFlags = scanCompliance(result.content, approved, restricted);
  const newVersion = latest.version + 1;

  await db.insert(schema.draftVersions).values({
    orgId: ctx.orgId,
    draftId,
    version: newVersion,
    content: result.content,
    markdownPreview: renderMarkdownPreview(result.content),
    generationInputs: inputs,
    model: `${result.model} (${PROMPT_VERSION})`,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    revisionReason,
    complianceFlags,
    createdBy: ctx.userId,
  });

  await db
    .update(schema.advertorialDrafts)
    .set({
      title: result.content.title,
      status: draft.status === "draft_generated" ? "draft_generated" : "revised",
      currentVersion: newVersion,
      angle: result.content.mainAngle,
    })
    .where(eq(schema.advertorialDrafts.id, draftId));

  await audit(ctx, "draft.regenerated", {
    entityType: "draft",
    entityId: draftId,
    metadata: { version: newVersion, revisionReason: revisionReason.slice(0, 500) },
  });

  return { draftId, version: newVersion };
}
