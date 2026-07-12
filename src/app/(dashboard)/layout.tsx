import type { ReactNode } from "react";
import { requireCtx } from "@/server/auth/session";
import { isPlatformAdmin } from "@/server/auth/platformAdmin";
import { getOrg } from "@/server/services/orgs";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { TrialBanner } from "@/components/dashboard/trial-banner";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireCtx();
  const org = await getOrg(ctx);
  const platformAdmin = isPlatformAdmin(ctx.email);

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Persistent sidebar ≥lg; drawer (in the topbar slot) below. */}
      <Sidebar role={ctx.role} platformAdmin={platformAdmin} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          ctx={ctx}
          orgName={org.name}
          menuSlot={<MobileNav role={ctx.role} platformAdmin={platformAdmin} />}
        />
        <main className="flex-1 overflow-y-auto">
          {/* Server-rendered trial/access status — authoritative, not a client countdown. */}
          <TrialBanner orgId={ctx.orgId} />
          <div
            className="rise-in mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8"
            style={{
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
