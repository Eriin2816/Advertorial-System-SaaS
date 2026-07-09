import { PageHeader, Card, Badge } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";

/**
 * Honest placeholder for future-phase modules — clearly labeled, never mocked
 * (MASTER_PROMPT: "Do not mock important production flows unless clearly labeled").
 */
export function ComingSoon({
  title,
  description,
  phase,
  icon,
  planned,
}: {
  title: string;
  description: string;
  phase: string;
  icon: IconName;
  planned: string[];
}) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <Card className="px-8 py-12">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon name={icon} className="h-6 w-6" />
          </div>
          <Badge tone="blue">{phase}</Badge>
          <h2 className="mt-3 font-display text-lg font-bold text-ink">
            Scheduled for {phase}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            This module is part of the roadmap in PROJECT_PLAN.md and isn&apos;t
            active yet. Nothing here is mocked.
          </p>
          <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left">
            {planned.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-[13px] text-ink-soft">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}
