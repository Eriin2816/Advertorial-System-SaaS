import { requireCtx } from "@/server/auth/session";
import { listIntegrations } from "@/server/services/integrations";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { IntegrationForm } from "./integration-form";

export const metadata = { title: "Integrations" };

const statusTone = {
  unconfigured: "neutral",
  active: "success",
  error: "danger",
  disabled: "warning",
} as const;

export default async function IntegrationsPage() {
  const ctx = await requireCtx();
  const integrations = await listIntegrations(ctx);
  const byProvider = new Map(integrations.map((i) => [i.provider, i]));

  const envFallbacks = {
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    slack: Boolean(process.env.SLACK_BOT_TOKEN),
  };

  const cards: {
    provider: "anthropic" | "slack" | "shopify" | "figma";
    title: string;
    description: string;
    credentialLabel: string;
    credentialPlaceholder: string;
    configFields: { key: string; label: string; placeholder: string }[];
    phase?: string;
    envFallback?: boolean;
  }[] = [
    {
      provider: "anthropic",
      title: "Anthropic (Claude)",
      description:
        "Powers advertorial generation. Org key overrides the platform ANTHROPIC_API_KEY.",
      credentialLabel: "API key",
      credentialPlaceholder: "sk-ant-…",
      configFields: [],
      envFallback: envFallbacks.anthropic,
    },
    {
      provider: "slack",
      title: "Slack approvals",
      description:
        "Routes review requests to Brendan with approve/revise/reject buttons. Set the interactivity URL to /api/webhooks/slack/interactive and SLACK_SIGNING_SECRET in the environment.",
      credentialLabel: "Bot token",
      credentialPlaceholder: "xoxb-…",
      configFields: [
        {
          key: "approvalChannel",
          label: "Approval channel / user ID",
          placeholder: "C0123456789 or U0123456789",
        },
      ],
      envFallback: envFallbacks.slack,
    },
    {
      provider: "shopify",
      title: "Shopify",
      description:
        "Data ingestion (Phase 2) and publishing (Phase 3). Config can be stored now; nothing calls Shopify yet.",
      credentialLabel: "Admin API access token",
      credentialPlaceholder: "shpat_…",
      configFields: [
        {
          key: "storeDomain",
          label: "Store domain",
          placeholder: "your-store.myshopify.com",
        },
      ],
      phase: "Phase 2–3",
    },
    {
      provider: "figma",
      title: "Figma",
      description:
        "Posts design handoff packages as comments on your Figma file (token needs file_comments:write). In-file content creation requires a Figma plugin — Phase 4.",
      credentialLabel: "Personal access token",
      credentialPlaceholder: "figd_…",
      configFields: [
        {
          key: "defaultFileKey",
          label: "Default file key",
          placeholder: "from figma.com/design/<key>/…",
        },
      ],
    },
  ];

  return (
    <div>
      <PageHeader
        title="Integrations"
        description="Credentials are encrypted at rest (AES-256-GCM) and only decrypted server-side at call time. Changes are audit-logged."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {cards.map((card) => {
          const row = byProvider.get(card.provider);
          const status = row?.status ?? "unconfigured";
          return (
            <Card key={card.provider}>
              <CardHeader
                title={card.title}
                description={card.description}
                actions={
                  <div className="flex items-center gap-1.5">
                    {card.phase && <Badge tone="blue">{card.phase}</Badge>}
                    {card.envFallback && status !== "active" && (
                      <Badge tone="cyan">env fallback active</Badge>
                    )}
                    <Badge tone={statusTone[status]}>{status}</Badge>
                  </div>
                }
              />
              <IntegrationForm
                provider={card.provider}
                credentialLabel={card.credentialLabel}
                credentialPlaceholder={card.credentialPlaceholder}
                credentialsHint={row?.credentialsHint ?? null}
                configFields={card.configFields.map((f) => ({
                  ...f,
                  value: row?.config[f.key] ?? "",
                }))}
              />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
