import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit, auditExternal } from "@/server/services/audit";
import { assertTransition } from "@/server/services/drafts/stateMachine";
import { slackForOrg } from "@/server/integrations/slack/client";
import {
  approvalMessageBlocks,
  decisionBlocks,
  type DraftActionValue,
} from "@/server/integrations/slack/blocks";
import { withRetry } from "@/server/lib/retry";
import { recordInternalEvent } from "@/server/services/analytics";
import { logger } from "@/server/lib/logger";
import { canApproveDrafts } from "@/shared/approvals";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/lib/errors";
import type { KnownBlock } from "@slack/web-api";

type Decision = "approved" | "rejected" | "revision_requested";

async function loadDraftAndLatestVersion(orgId: string, draftId: string) {
  const drafts = await db
    .select()
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.id, draftId),
        eq(schema.advertorialDrafts.orgId, orgId),
      ),
    )
    .limit(1);
  const draft = drafts[0];
  if (!draft) throw new NotFoundError("Draft not found.");

  const versions = await db
    .select()
    .from(schema.draftVersions)
    .where(eq(schema.draftVersions.draftId, draftId))
    .orderBy(desc(schema.draftVersions.version))
    .limit(1);
  const version = versions[0];
  if (!version) throw new NotFoundError("Draft has no versions.");
  return { draft, version };
}

/**
 * Send a draft for review: state transition + Slack Block Kit message when
 * Slack is configured. Dashboard review always works regardless.
 */
export async function sendDraftForReview(ctx: AuthCtx, draftId: string) {
  requirePermission(ctx, "drafts:send_for_review");
  await requireActiveOrgAccess(ctx.orgId);
  const { draft, version } = await loadDraftAndLatestVersion(ctx.orgId, draftId);
  assertTransition(draft.status, "sent_for_review");

  const { ensureShareToken } = await import("@/server/services/preview");
  const shareToken = await ensureShareToken(draftId);
  const previewUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/preview/${shareToken}`;

  let sentToSlack = false;
  let slackChannel: string | null = null;
  let slackMessageTs: string | null = null;

  const slack = await slackForOrg(ctx.orgId);
  if (slack) {
    try {
      const [brand] = await db
        .select({ name: schema.brands.name })
        .from(schema.brands)
        .where(eq(schema.brands.id, draft.brandId));
      const [node] = await db
        .select({ name: schema.productNodes.name })
        .from(schema.productNodes)
        .where(eq(schema.productNodes.id, draft.productNodeId));

      const actionValue: DraftActionValue = {
        draftId: draft.id,
        versionId: version.id,
        orgId: ctx.orgId,
      };
      const blocks = approvalMessageBlocks({
        brandName: brand?.name ?? "Brand",
        nodeName: node?.name ?? "Node",
        version: version.version,
        content: version.content,
        complianceFlags: version.complianceFlags,
        appUrl: process.env.APP_URL ?? "http://localhost:3000",
        draftId: draft.id,
        previewUrl,
        actionValue,
      });

      const result = await withRetry("slack.postMessage", () =>
        slack.client.chat.postMessage({
          channel: slack.approvalChannel,
          text: `Review request: ${draft.title}`,
          blocks,
          unfurl_links: false,
        }),
      );
      sentToSlack = true;
      slackChannel = (result.channel as string) ?? null;
      slackMessageTs = (result.ts as string) ?? null;
    } catch (err) {
      // Slack being down must never block the review pipeline.
      logger.error("slack review message failed", { err: String(err), draftId });
    }
  }

  await db
    .update(schema.advertorialDrafts)
    .set({ status: "sent_for_review", slackChannel, slackMessageTs })
    .where(eq(schema.advertorialDrafts.id, draftId));

  await audit(ctx, "draft.sent_for_review", {
    entityType: "draft",
    entityId: draftId,
    metadata: { version: version.version, sentToSlack },
  });

  return { sentToSlack };
}

/** Shared decision core used by both Slack and dashboard paths. */
async function applyDecision(args: {
  orgId: string;
  draftId: string;
  versionId: string;
  decision: Decision;
  feedback?: string;
  decidedVia: "slack" | "dashboard";
  decidedByUserId?: string;
  slackUserId?: string;
  slackUserName?: string;
  slackChannel?: string;
  slackMessageTs?: string;
  actorLabel: string;
}) {
  const { draft } = await loadDraftAndLatestVersion(args.orgId, args.draftId);
  assertTransition(draft.status, args.decision);

  if (
    (args.decision === "rejected" || args.decision === "revision_requested") &&
    !args.feedback?.trim()
  ) {
    throw new ValidationError("Feedback is required to reject or request revision.");
  }

  await db.insert(schema.approvals).values({
    orgId: args.orgId,
    draftId: args.draftId,
    versionId: args.versionId,
    decision: args.decision,
    feedback: args.feedback?.trim() || null,
    decidedVia: args.decidedVia,
    decidedByUserId: args.decidedByUserId ?? null,
    slackUserId: args.slackUserId ?? null,
    slackUserName: args.slackUserName ?? null,
    slackChannel: args.slackChannel ?? null,
    slackMessageTs: args.slackMessageTs ?? null,
  });

  await db
    .update(schema.advertorialDrafts)
    .set({ status: args.decision })
    .where(eq(schema.advertorialDrafts.id, args.draftId));

  await auditExternal(
    args.orgId,
    args.decidedVia === "slack" ? "slack" : "user",
    args.actorLabel,
    `draft.${args.decision}`,
    {
      entityType: "draft",
      entityId: args.draftId,
      actorUserId: args.decidedByUserId,
      metadata: {
        title: draft.title,
        via: args.decidedVia,
        feedback: args.feedback?.slice(0, 500),
      },
    },
  );

  await recordInternalEvent(args.orgId, "approval_submitted", {
    draftId: args.draftId,
    brandId: draft.brandId,
    productNodeId: draft.productNodeId,
  });

  // Update the Slack message in place (best-effort) so the thread shows the outcome.
  const channel = args.slackChannel ?? draft.slackChannel;
  const ts = args.slackMessageTs ?? draft.slackMessageTs;
  if (channel && ts) {
    try {
      const slack = await slackForOrg(args.orgId);
      if (slack) {
        const history = await slack.client.conversations.history({
          channel,
          latest: ts,
          inclusive: true,
          limit: 1,
        });
        const original = (history.messages?.[0]?.blocks ?? []) as KnownBlock[];
        await slack.client.chat.update({
          channel,
          ts,
          text: `Draft ${args.decision.replaceAll("_", " ")}`,
          blocks: decisionBlocks({
            originalBlocks: original,
            decision: args.decision,
            deciderName: args.actorLabel,
            feedback: args.feedback,
          }),
        });
      }
    } catch (err) {
      logger.warn("slack message update failed", { err: String(err) });
    }
  }

  return { decision: args.decision };
}

/** Decision from the dashboard (Approvals section). */
export async function decideDraftFromDashboard(
  ctx: AuthCtx,
  args: { draftId: string; decision: Decision; feedback?: string },
) {
  // Approver roles are configurable per workspace (super_admin always allowed).
  const [org] = await db
    .select({ settings: schema.organizations.settings })
    .from(schema.organizations)
    .where(eq(schema.organizations.id, ctx.orgId))
    .limit(1);
  if (!canApproveDrafts(ctx.role, org?.settings)) {
    throw new ForbiddenError(
      `Your role (${ctx.role.replaceAll("_", " ")}) can't act on approvals in this workspace.`,
    );
  }
  await requireActiveOrgAccess(ctx.orgId);
  const { version } = await loadDraftAndLatestVersion(ctx.orgId, args.draftId);
  return applyDecision({
    orgId: ctx.orgId,
    draftId: args.draftId,
    versionId: version.id,
    decision: args.decision,
    feedback: args.feedback,
    decidedVia: "dashboard",
    decidedByUserId: ctx.userId,
    actorLabel: ctx.email,
  });
}

/**
 * Decision from Slack interactivity (signature already verified by the route).
 * Authorization: possession of a valid signed payload whose action value we
 * created for this org/draft/version. No dashboard session exists here.
 */
export async function decideDraftFromSlack(args: {
  value: DraftActionValue;
  decision: Decision;
  feedback?: string;
  slackUserId: string;
  slackUserName: string;
  channel?: string;
  messageTs?: string;
}) {
  // Trial/access enforcement also covers the Slack webhook path — an expired
  // or suspended org can't approve via Slack buttons either.
  await requireActiveOrgAccess(args.value.orgId);
  return applyDecision({
    orgId: args.value.orgId,
    draftId: args.value.draftId,
    versionId: args.value.versionId,
    decision: args.decision,
    feedback: args.feedback,
    decidedVia: "slack",
    slackUserId: args.slackUserId,
    slackUserName: args.slackUserName,
    slackChannel: args.channel,
    slackMessageTs: args.messageTs,
    actorLabel: `slack:${args.slackUserName}`,
  });
}
