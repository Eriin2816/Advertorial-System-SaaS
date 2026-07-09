import { signOut } from "@/server/auth";
import { Icon } from "@/components/icons";
import type { AuthCtx } from "@/server/auth/permissions";

export function Topbar({ ctx, orgName }: { ctx: AuthCtx; orgName: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface/80 px-6 backdrop-blur">
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <span className="font-medium text-ink-soft">{orgName}</span>
        <span className="text-faint">/</span>
        <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-strong">
          {ctx.role.replaceAll("_", " ")}
        </span>
      </div>

      <details className="group relative">
        <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-sunken [&::-webkit-details-marker]:hidden">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
            {ctx.name.slice(0, 1).toUpperCase() || "U"}
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-[13px] font-medium text-ink">{ctx.name}</div>
            <div className="text-[11px] text-faint">{ctx.email}</div>
          </div>
        </summary>
        <div className="absolute right-0 top-full z-20 mt-1.5 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-pop">
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-ink-soft hover:bg-sunken"
            >
              <Icon name="logout" className="h-4 w-4 text-faint" />
              Sign out
            </button>
          </form>
        </div>
      </details>
    </header>
  );
}
