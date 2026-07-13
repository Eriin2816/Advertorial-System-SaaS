import type { ReactNode } from "react";
import { signOut } from "@/server/auth";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AuthCtx } from "@/server/auth/permissions";

export function Topbar({
  ctx,
  orgName,
  menuSlot,
}: {
  ctx: AuthCtx;
  orgName: string;
  menuSlot?: ReactNode;
}) {
  return (
    <header
      className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface/80 px-3 backdrop-blur sm:px-6"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        {menuSlot}
        <div className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
          <span className="truncate font-medium text-ink-soft">{orgName}</span>
          <span className="hidden text-faint sm:inline">/</span>
          <span className="label-mono hidden whitespace-nowrap rounded-md bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-medium text-accent-strong sm:inline">
            {ctx.role.replaceAll("_", " ")}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <ThemeToggle />

        <details className="group relative shrink-0">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-sunken [&::-webkit-details-marker]:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
            {ctx.name.slice(0, 1).toUpperCase() || "U"}
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-[13px] font-medium text-ink">{ctx.name}</div>
            <div className="text-[11px] text-faint">{ctx.email}</div>
          </div>
        </summary>
        <div className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-pop">
          <div className="border-b border-line px-2.5 py-2 sm:hidden">
            <div className="truncate text-[13px] font-medium text-ink">
              {ctx.name}
            </div>
            <div className="truncate text-[11px] text-faint">{ctx.email}</div>
            <div className="mt-1 text-[11px] font-semibold text-accent-strong">
              {ctx.role.replaceAll("_", " ")}
            </div>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-ink-soft hover:bg-sunken"
            >
              <Icon name="logout" className="h-4 w-4 text-faint" />
              Sign out
            </button>
          </form>
        </div>
        </details>
      </div>
    </header>
  );
}
