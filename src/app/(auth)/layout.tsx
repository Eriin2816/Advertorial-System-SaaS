import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-primary p-10 lg:flex">
        <div className="dot-grid absolute inset-0" aria-hidden />
        <div
          className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-white/5 blur-3xl"
          aria-hidden
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold text-white">
            A
          </div>
          <span className="font-display text-lg font-semibold text-white">
            Adverts<span className="text-cyan-300">AI</span>
          </span>
        </div>

        <div className="relative z-10">
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white">
            Advertorials that ship
            <span className="text-cyan-300"> with proof,</span>
            <br />
            not promises.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
            AI-generated advertorial copy, grounded in your approved claims,
            reviewed by humans, and tracked from draft to published page.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-white/50">
          <span>Claim-safe generation</span>
          <span className="h-1 w-1 rounded-full bg-white/30" />
          <span>Human approval loop</span>
          <span className="h-1 w-1 rounded-full bg-white/30" />
          <span>Full audit trail</span>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center bg-canvas px-6 py-12">
        <div className="rise-in w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
