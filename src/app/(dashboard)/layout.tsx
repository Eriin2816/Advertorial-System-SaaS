import type { ReactNode } from "react";
import { requireCtx } from "@/server/auth/session";
import { getOrg } from "@/server/services/orgs";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireCtx();
  const org = await getOrg(ctx);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar role={ctx.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar ctx={ctx} orgName={org.name} />
        <main className="flex-1 overflow-y-auto">
          <div className="rise-in mx-auto max-w-6xl px-6 py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
