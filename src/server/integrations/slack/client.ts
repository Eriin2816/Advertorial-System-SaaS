import { WebClient } from "@slack/web-api";
import { resolveCredential } from "@/server/services/integrations";

export interface SlackConfig {
  client: WebClient;
  approvalChannel: string;
}

/**
 * Slack config for an org: org-stored bot token (Integrations page) first,
 * SLACK_BOT_TOKEN env fallback. Returns null when unconfigured — the approval
 * flow then degrades to dashboard-only review (never a hard dependency).
 */
export async function slackForOrg(orgId: string): Promise<SlackConfig | null> {
  if (process.env.FEATURE_SLACK_APPROVALS === "false") return null;
  const { credential, config } = await resolveCredential(
    orgId,
    "slack",
    "SLACK_BOT_TOKEN",
  );
  const approvalChannel =
    config.approvalChannel ?? process.env.SLACK_APPROVAL_CHANNEL ?? "";
  if (!credential || !approvalChannel) return null;
  return { client: new WebClient(credential), approvalChannel };
}
