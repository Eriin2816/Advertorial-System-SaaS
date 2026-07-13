"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";

type Theme = "light" | "dark";

/**
 * Light/dark switch. The pre-paint script in the root layout sets
 * `data-theme` on <html> before hydration; this component only reflects and
 * flips it. We read the attribute through useSyncExternalStore so the server
 * snapshot ("light") is used during hydration and the real value swaps in
 * right after — no flash of the wrong mode and no hydration mismatch.
 */
function subscribe(callback: () => void) {
  window.addEventListener("themechange", callback);
  return () => window.removeEventListener("themechange", callback);
}

function getSnapshot(): Theme {
  return (
    (document.documentElement.getAttribute("data-theme") as Theme) ?? "light"
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    getSnapshot,
    () => "light",
  );

  const toggle = useCallback(() => {
    const current =
      (document.documentElement.getAttribute("data-theme") as Theme) ?? "light";
    const next: Theme = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* ignore private-mode storage errors */
    }
    window.dispatchEvent(new Event("themechange"));
  }, []);

  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={`flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-soft transition-colors hover:bg-sunken hover:text-ink ${className}`}
    >
      <Icon name={isDark ? "sun" : "moon"} className="h-4 w-4" />
    </button>
  );
}
