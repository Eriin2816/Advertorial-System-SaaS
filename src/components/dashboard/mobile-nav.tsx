"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BrandWordmark, SidebarContent } from "./sidebar";
import type { MemberRole } from "@/shared/types";

/**
 * Mobile navigation: hamburger trigger + slide-in drawer (below lg only).
 * Behavior contract (MOBILE_RESPONSIVE_AUDIT.md):
 *  - closes after navigation, on Escape, and on backdrop tap
 *  - locks background scroll while open
 *  - moves focus into the drawer on open, restores it on close
 *  - ≥44px touch targets, safe-area aware
 */
export function MobileNav({
  role,
  platformAdmin = false,
}: {
  role: MemberRole;
  platformAdmin?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Escape closes; background scroll locks while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close]);

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        onClick={() => setOpen(true)}
        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink-soft hover:bg-sunken"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="h-5 w-5"
          aria-hidden
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Portaled to <body>: the topbar's backdrop-blur creates a containing
          block for fixed descendants, which would trap the overlay inside it. */}
      {open &&
        createPortal(
        <div className="fixed inset-0 z-40" role="presentation">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={close}
            aria-hidden
          />
          {/* Drawer */}
          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] animate-[drawer-in_0.22s_cubic-bezier(0.22,1,0.36,1)] flex-col bg-surface shadow-pop outline-none"
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
              paddingLeft: "env(safe-area-inset-left)",
            }}
          >
            <div className="flex items-center justify-between px-5 pb-4 pt-5">
              <BrandWordmark />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={close}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-sunken"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <SidebarContent role={role} platformAdmin={platformAdmin} onNavigate={close} />
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}
