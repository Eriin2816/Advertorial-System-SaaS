import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySlackSignature } from "@/server/integrations/slack/verify";
import { slackForOrg } from "@/server/integrations/slack/client";
import { feedbackModalView } from "@/server/integrations/slack/blocks";
import { decideDraftFromSlack } from "@/server/services/approvals";
import { logger } from "@/server/lib/logger";

export const runtime = "nodejs";

const actionValueSchema = z.object({
  draftId: z.string().uuid(),
  versionId: z.string().uuid(),
  orgId: z.string().uuid(),
});

const modalMetadataSchema = actionValueSchema.extend({
  channel: z.string().optional(),
  messageTs: z.string().optional(),
  decision: z.enum(["rejected", "revision_requested"]),
});

/**
 * Slack interactivity endpoint (buttons + modal submissions).
 * Public route protected by Slack signature verification (HMAC + 5-min window).
 */
export async function POST(req: Request) {
  const rawBody = await req.text();

  const verified = verifySlackSignature({
    rawBody,
    timestamp: req.headers.get("x-slack-request-timestamp"),
    signature: req.headers.get("x-slack-signature"),
  });
  if (!verified) {
    logger.warn("slack webhook signature verification failed");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    const params = new URLSearchParams(rawBody);
    payload = JSON.parse(params.get("payload") ?? "{}");
  } catch {
    return NextResponse.json({ error: "malformed payload" }, { status: 400 });
  }

  try {
    if (payload.type === "block_actions") {
      return await handleBlockAction(payload);
    }
    if (payload.type === "view_submission") {
      return await handleViewSubmission(payload);
    }
    return NextResponse.json({}, { status: 200 });
  } catch (err) {
    logger.error("slack webhook processing failed", { err: String(err) });
    // Always ack Slack with 200 to avoid retries storms; error is logged.
    return NextResponse.json({}, { status: 200 });
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function handleBlockAction(payload: any) {
  const action = payload.actions?.[0];
  if (!action) return NextResponse.json({}, { status: 200 });

  const parsed = actionValueSchema.safeParse(
    JSON.parse(String(action.value ?? "{}")),
  );
  if (!parsed.success) {
    logger.warn("slack action with invalid value payload");
    return NextResponse.json({}, { status: 200 });
  }
  const value = parsed.data;
  const slackUserId = String(payload.user?.id ?? "unknown");
  const slackUserName = String(
    payload.user?.name ?? payload.user?.username ?? "unknown",
  );
  const channel = payload.channel?.id as string | undefined;
  const messageTs = payload.message?.ts as string | undefined;

  if (action.action_id === "draft_approve") {
    await decideDraftFromSlack({
      value,
      decision: "approved",
      slackUserId,
      slackUserName,
      channel,
      messageTs,
    });
    return NextResponse.json({}, { status: 200 });
  }

  if (action.action_id === "draft_reject" || action.action_id === "draft_revise") {
    const decision =
      action.action_id === "draft_reject" ? "rejected" : "revision_requested";
    // Open a modal to capture required feedback text.
    const slack = await slackForOrg(value.orgId);
    if (slack && payload.trigger_id) {
      await slack.client.views.open({
        trigger_id: payload.trigger_id,
        view: feedbackModalView({
          decision,
          privateMetadata: JSON.stringify({
            ...value,
            channel,
            messageTs,
            decision,
          }),
        }),
      });
    }
    return NextResponse.json({}, { status: 200 });
  }

  return NextResponse.json({}, { status: 200 });
}

async function handleViewSubmission(payload: any) {
  const view = payload.view;
  const meta = modalMetadataSchema.safeParse(
    JSON.parse(String(view?.private_metadata ?? "{}")),
  );
  if (!meta.success) {
    return NextResponse.json({}, { status: 200 });
  }

  const feedback = String(
    view?.state?.values?.feedback_block?.feedback_input?.value ?? "",
  );
  const slackUserId = String(payload.user?.id ?? "unknown");
  const slackUserName = String(
    payload.user?.name ?? payload.user?.username ?? "unknown",
  );

  await decideDraftFromSlack({
    value: {
      draftId: meta.data.draftId,
      versionId: meta.data.versionId,
      orgId: meta.data.orgId,
    },
    decision: meta.data.decision,
    feedback,
    slackUserId,
    slackUserName,
    channel: meta.data.channel,
    messageTs: meta.data.messageTs,
  });

  // Empty 200 body closes the modal.
  return new NextResponse(null, { status: 200 });
}
