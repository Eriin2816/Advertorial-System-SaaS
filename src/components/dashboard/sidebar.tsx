"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import type { MemberRole } from "@/shared/types";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  phase?: string; // future-phase tag
  adminOnly?: boolean;
}

const NAV: { group: string | null; items: NavItem[] }[] = [
  {
    group: null,
    items: [{ href: "/", label: "Overview", icon: "overview" }],
  },
  {
    group: "Workspace",
    items: [
      { href: "/brands", label: "Brands", icon: "brand" },
      { href: "/product-nodes", label: "Product Nodes", icon: "node" },
    ],
  },
  {
    group: "Pipeline",
    items: [
      { href: "/generator", label: "Generator", icon: "sparkle" },
      { href: "/drafts", label: "Drafts", icon: "draft" },
      { href: "/approvals", label: "Approvals", icon: "approval" },
      { href: "/design-queue", label: "Design Queue", icon: "design" },
      { href: "/shopify", label: "Shopify Publishing", icon: "shopify", phase: "P2" },
    ],
  },
  {
    group: "Insights",
    items: [
      { href: "/analytics", label: "Analytics", icon: "analytics" },
      { href: "/experiments", label: "Experiments", icon: "experiment", phase: "P3" },
    ],
  },
  {
    group: "Library",
    items: [
      { href: "/research", label: "Research Library", icon: "research", phase: "P2" },
      { href: "/competitors", label: "Competitors", icon: "competitor", phase: "P2" },
      { href: "/claims", label: "Claims Library", icon: "claims" },
      { href: "/compliance", label: "Compliance", icon: "compliance" },
    ],
  },
  {
    group: "Administration",
    items: [
      { href: "/integrations", label: "Integrations", icon: "integrations", adminOnly: true },
      { href: "/audit-logs", label: "Audit Logs", icon: "audit", adminOnly: true },
      { href: "/settings", label: "Settings", icon: "settings" },
    ],
  },
];

export function Sidebar({ role }: { role: MemberRole }) {
  const pathname = usePathname();
  const isAdmin = role === "super_admin" || role === "admin";

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-line bg-surface">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-display text-sm font-bold text-white">
          D
        </div>
        <div className="leading-tight">
          <div className="font-display text-[15px] font-bold text-ink">
            DashboardAI
          </div>
          <div className="text-[11px] text-faint">Advertorial Platform</div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {NAV.map(({ group, items }) => {
          const visible = items.filter((i) => !i.adminOnly || isAdmin);
          if (visible.length === 0) return null;
          return (
            <div key={group ?? "root"}>
              {group && (
                <div className="mb-1.5 px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                  {group}
                </div>
              )}
              <ul className="space-y-0.5">
                {visible.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-primary-soft text-primary"
                            : "text-ink-soft hover:bg-sunken hover:text-ink"
                        }`}
                      >
                        <Icon
                          name={item.icon}
                          className={`h-4 w-4 ${active ? "text-accent-strong" : "text-faint group-hover:text-ink-soft"}`}
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.phase && (
                          <span className="rounded border border-line-strong px-1 text-[9.5px] font-semibold text-faint">
                            {item.phase}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
