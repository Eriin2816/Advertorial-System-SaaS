import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Auth shell — a full-screen "cosmic" dark scene (recreated in CSS, see
 * globals.css). Forces `data-theme="dark"` regardless of the dashboard
 * preference so the login/register/invite screens always read on black.
 * Content is a single centered, stacked column: wordmark → page heading →
 * form card.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-theme="dark"
      className="cosmic relative flex min-h-screen flex-col overflow-hidden text-ink"
    >
      {/* atmospheric layers */}
      <div
        className="cosmic-stars pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div
        className="cosmic-beams pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div
        className="cosmic-bloom pointer-events-none absolute inset-0"
        aria-hidden
      />

      {/* centered, stacked content */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-14">
        <Link
          href="/"
          className="group mb-10 flex items-center gap-2.5 transition-opacity hover:opacity-90 focus-visible:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold text-[#05070b]">
            A
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            Adverts<span className="text-accent-strong">AI</span>
          </span>
        </Link>

        <div className="rise-in w-full max-w-md">{children}</div>
      </main>

      {/* footer eyebrow — mono, like the reference tag pill */}
      <footer className="relative z-10 flex justify-center px-6 pb-10">
        <span className="label-mono rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10.5px] text-ink-soft backdrop-blur-sm">
          Claim-safe · Human-approved · Fully audited
        </span>
      </footer>
    </div>
  );
}
