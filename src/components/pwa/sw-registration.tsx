"use client";

import { useEffect } from "react";

/**
 * Registers the AdvertsAI service worker in production builds only.
 * In development it actively unregisters any stale worker so a previously
 * run production build can't interfere with HMR.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Registration failure is non-fatal — the app works without a SW.
      });
    } else {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {});
    }
  }, []);

  return null;
}
