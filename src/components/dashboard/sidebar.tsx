"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import type { MemberRole } from "@/shared/types";
import { hasPermission, type Permission } from "@/shared/permissions";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  perm?: Permission; // hide from roles that lack this permission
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
      { href: "/generator", label: "Generator", icon: "sparkle", perm: "drafts:generate" },
      { href: "/drafts", label: "Drafts", icon: "draft" },
      { href: "/approvals", label: "Approvals", icon: "approval" },
      { href: "/design-queue", label: "Design Queue", icon: "design" },
      { href: "/shopify", label: "Shopify Publishing", icon: "shopify" },
    ],
  },
  {
    group: "Insights",
    items: [
      { href: "/analytics", label: "Analytics", icon: "analytics" },
      { href: "/experiments", label: "Experiments", icon: "experiment" },
    ],
  },
  {
    group: "Library",
    items: [
      { href: "/research", label: "Research Library", icon: "research" },
      { href: "/competitors", label: "Competitors", icon: "competitor" },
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

export function BrandWordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-sm font-bold text-white">
        A
      </div>
      <div className="leading-tight">
        <div className="font-display text-[15px] font-bold text-ink">
          Adverts<span className="text-accent-strong">AI</span>
        </div>
        <div className="text-[11px] text-faint">Advertorial Automation</div>
      </div>
    </div>
  );
}

/**
 * Shared navigation content — rendered inside the persistent desktop sidebar
 * and the mobile drawer. `onNavigate` lets the drawer close itself after a
 * link is tapped.
 */
export function SidebarContent({
  role,
  platformAdmin = false,
  onNavigate,
}: {
  role: MemberRole;
  /** Platform operator (PLATFORM_ADMIN_EMAILS) — shows the Platform group. */
  platformAdmin?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isAdmin = role === "super_admin" || role === "admin";
  const nav: typeof NAV = platformAdmin
    ? [
        ...NAV,
        {
          group: "Platform",
          items: [{ href: "/admin", label: "Client Trials", icon: "audit" }],
        },
      ]
    : NAV;

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
      {nav.map(({ group, items }) => {
        const visible = items.filter(
          (i) =>
            (!i.adminOnly || isAdmin) && (!i.perm || hasPermission(role, i.perm)),
        );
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
                      onClick={onNavigate}
                      className={`group flex min-h-[40px] items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors ${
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
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

/** Persistent desktop sidebar — hidden below lg; mobile uses the drawer. */
export function Sidebar({
  role,
  platformAdmin = false,
}: {
  role: MemberRole;
  platformAdmin?: boolean;
}) {
  return (
    <aside className="hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
      <div className="px-5 pb-5 pt-6">
        <BrandWordmark />
      </div>
      <SidebarContent role={role} platformAdmin={platformAdmin} />
    </aside>
  );
}
