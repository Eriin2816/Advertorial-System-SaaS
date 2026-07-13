import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TdHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

/* ── Buttons ─────────────────────────────────────────────────────────── */

const buttonVariants = {
  primary:
    "bg-primary text-white hover:bg-primary-hover shadow-sm disabled:bg-primary/50",
  accent:
    "bg-accent text-white hover:bg-accent-strong shadow-sm disabled:bg-accent/50",
  secondary:
    "bg-surface text-ink border border-line-strong hover:border-faint hover:bg-sunken",
  ghost: "text-ink-soft hover:bg-sunken",
  danger:
    "bg-danger-soft text-danger border border-danger/20 hover:bg-danger hover:text-white",
  success:
    "bg-success text-white hover:brightness-110 shadow-sm disabled:bg-success/50",
} as const;

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonVariants;
  size?: "sm" | "md";
}) {
  // ≥44px touch targets on mobile; exact desktop heights restored at sm:.
  const sizes =
    size === "sm"
      ? "min-h-10 sm:min-h-0 sm:h-8 px-3 text-[13px]"
      : "min-h-11 sm:min-h-0 sm:h-9.5 px-4 text-sm";
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-70 ${sizes} ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  );
}

/* ── Form fields ─────────────────────────────────────────────────────── */

// 16px font on mobile prevents iOS Safari's focus-zoom; ≥44px touch height.
// Desktop keeps the original compact sizing at sm: and up.
const fieldBase =
  "w-full rounded-lg border border-line-strong bg-surface px-3 text-base sm:text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-sunken disabled:text-muted";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input className={`${fieldBase} h-11 sm:h-9.5 ${className}`} {...props} />
  );
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={`${fieldBase} py-2 ${className}`} rows={4} {...props} />
  );
}

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${fieldBase} h-11 sm:h-9.5 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
  required,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-2">
        <span className="text-[13px] font-medium text-ink-soft">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
        {hint && <span className="text-xs text-faint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

/* ── Surfaces ────────────────────────────────────────────────────────── */

export function Card({
  className = "",
  id,
  children,
}: {
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={`rounded-xl border border-line bg-surface shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-ink">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-[13px] text-muted">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}

/* ── Badges & status ─────────────────────────────────────────────────── */

const badgeTones = {
  neutral: "bg-sunken text-ink-soft border-line-strong",
  blue: "bg-primary-soft text-primary border-primary/20",
  cyan: "bg-accent-soft text-accent-strong border-accent/25",
  success: "bg-success-soft text-success border-success/20",
  warning: "bg-warning-soft text-warning border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/20",
} as const;

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${badgeTones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

import type { DraftStatus } from "@/shared/types";

const statusTone: Record<DraftStatus, keyof typeof badgeTones> = {
  draft_generated: "neutral",
  sent_for_review: "blue",
  approved: "success",
  rejected: "danger",
  revision_requested: "warning",
  revised: "cyan",
  approved_for_design: "success",
  sent_to_design: "cyan",
  ready_for_shopify: "blue",
  published: "success",
  archived: "neutral",
};

export function StatusBadge({ status }: { status: DraftStatus }) {
  return (
    <Badge tone={statusTone[status]}>{status.replaceAll("_", " ")}</Badge>
  );
}

const riskTone: Record<string, keyof typeof badgeTones> = {
  low: "neutral",
  medium: "warning",
  high: "warning",
  critical: "danger",
};

export function RiskBadge({ level }: { level: string }) {
  return <Badge tone={riskTone[level] ?? "neutral"}>{level}</Badge>;
}

/* ── Page scaffolding ────────────────────────────────────────────────── */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[22px] font-bold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
        <span className="text-lg leading-none">＋</span>
      </div>
      <h3 className="font-display text-[15px] font-semibold text-ink">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ── Tables ──────────────────────────────────────────────────────────── */

export function Table({ children }: { children: ReactNode }) {
  // Mobile strategy: controlled horizontal scroll inside the card — a
  // minimum table width keeps columns readable instead of crushing them.
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-card">
      <table className="w-full text-sm max-sm:min-w-[640px]">{children}</table>
    </div>
  );
}

export function THead({ cols }: { cols: string[] }) {
  return (
    <thead>
      <tr className="border-b border-line bg-sunken/60">
        {cols.map((c) => (
          <th
            key={c}
            className="px-4 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wide text-muted"
          >
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function TRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr
      className={`border-b border-line/70 last:border-0 hover:bg-sunken/40 ${className}`}
    >
      {children}
    </tr>
  );
}

export function TCell({
  children,
  className = "",
  ...props
}: {
  children: ReactNode;
  className?: string;
} & TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={`px-4 py-3 align-top ${className}`} {...props}>
      {children}
    </td>
  );
}

/* ── Feedback ────────────────────────────────────────────────────────── */

export function Alert({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "success" | "warning" | "info";
  children: ReactNode;
}) {
  const tones = {
    danger: "border-danger/25 bg-danger-soft text-danger",
    success: "border-success/25 bg-success-soft text-success",
    warning: "border-warning/25 bg-warning-soft text-warning",
    info: "border-accent/25 bg-accent-soft text-accent-strong",
  };
  return (
    <div className={`rounded-lg border px-3.5 py-2.5 text-[13px] ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      aria-label="Loading"
    />
  );
}
