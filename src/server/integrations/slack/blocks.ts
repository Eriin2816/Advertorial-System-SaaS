import type { KnownBlock } from "@slack/web-api";
import type { AdvertorialContent } from "@/shared/schemas/advertorial";
import type { ComplianceFlag } from "@/shared/types";

export interface DraftActionValue {
  draftId: string;
  versionId: string;
  orgId: string;
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function approvalMessageBlocks(args: {
  brandName: string;
  nodeName: string;
  version: number;
  content: AdvertorialContent;
  complianceFlags: ComplianceFlag[];
  appUrl: string;
  draftId: string;
  previewUrl?: string;
  actionValue: DraftActionValue;
}): KnownBlock[] {
  const { content, complianceFlags } = args;
  const value = JSON.stringify(args.actionValue);
  const highRisk = complianceFlags.filter(
    (f) => f.severity === "high" || f.severity === "critical",
  );

  const blocks: KnownBlock[] = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: truncate(`📝 Review: ${content.title}`, 150),
        emoji: true,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `*${args.brandName}* → ${args.nodeName} · v${args.version} · ${content.persona}`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Angle:* ${truncate(content.mainAngle, 300)}\n*Top headline:* ${truncate(content.headlineOptions[0] ?? "—", 200)}\n*Hook:* ${truncate(content.hookOptions[0] ?? "—", 400)}`,
      },
    },
  ];

  if (highRisk.length > 0) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `:warning: *${highRisk.length} compliance flag(s) require explicit approval:*\n${highRisk
          .slice(0, 5)
          .map((f) => `• [${f.severity}] ${truncate(f.detail, 150)}`)
          .join("\n")}`,
      },
    });
  }
  if (content.missingData.length > 0) {
    blocks.push({
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `:grey_question: ${content.missingData.length} missing-data placeholder(s) need human input before publish.`,
        },
      ],
    });
  }

  blocks.push(
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: [
          args.previewUrl
            ? `<${args.previewUrl}|👁 View as a landing page (no login)>`
            : null,
          `<${args.appUrl}/drafts/${args.draftId}|Open full draft in DashboardAI>`,
        ]
          .filter(Boolean)
          .join("  ·  "),
      },
    },
    {
      type: "actions",
      block_id: "draft_review_actions",
      elements: [
        {
          type: "button",
          style: "primary",
          text: { type: "plain_text", text: "✅ Approve", emoji: true },
          action_id: "draft_approve",
          value,
          confirm: highRisk.length
            ? {
                title: { type: "plain_text", text: "Compliance flags present" },
                text: {
                  type: "mrkdwn",
                  text: "This draft has high-risk compliance flags. Approve anyway?",
                },
                confirm: { type: "plain_text", text: "Approve" },
                deny: { type: "plain_text", text: "Cancel" },
              }
            : undefined,
        },
        {
          type: "button",
          text: { type: "plain_text", text: "✏️ Request revision", emoji: true },
          action_id: "draft_revise",
          value,
        },
        {
          type: "button",
          style: "danger",
          text: { type: "plain_text", text: "❌ Reject", emoji: true },
          action_id: "draft_reject",
          value,
        },
      ],
    },
  );

  return blocks;
}

/** Replace the action buttons with the decision outcome. */
export function decisionBlocks(args: {
  originalBlocks: KnownBlock[];
  decision: "approved" | "rejected" | "revision_requested";
  deciderName: string;
  feedback?: string;
}): KnownBlock[] {
  const label = {
    approved: ":white_check_mark: *Approved*",
    rejected: ":x: *Rejected*",
    revision_requested: ":pencil2: *Revision requested*",
  }[args.decision];

  const withoutActions = args.originalBlocks.filter(
    (b) => !("block_id" in b && b.block_id === "draft_review_actions"),
  );
  return [
    ...withoutActions,
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${label} by ${args.deciderName}${args.feedback ? `\n> ${args.feedback}` : ""}`,
      },
    },
  ];
}

export function feedbackModalView(args: {
  decision: "rejected" | "revision_requested";
  privateMetadata: string;
}) {
  const isReject = args.decision === "rejected";
  return {
    type: "modal" as const,
    callback_id: isReject ? "draft_reject_modal" : "draft_revise_modal",
    private_metadata: args.privateMetadata,
    title: {
      type: "plain_text" as const,
      text: isReject ? "Reject draft" : "Request revision",
    },
    submit: { type: "plain_text" as const, text: isReject ? "Reject" : "Send" },
    close: { type: "plain_text" as const, text: "Cancel" },
    blocks: [
      {
        type: "input" as const,
        block_id: "feedback_block",
        label: {
          type: "plain_text" as const,
          text: isReject ? "Why is this rejected?" : "What should change?",
        },
        element: {
          type: "plain_text_input" as const,
          action_id: "feedback_input",
          multiline: true,
          min_length: 5,
          max_length: 2000,
        },
      },
    ],
  };
}
