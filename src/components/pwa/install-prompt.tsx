"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, Card, CardHeader } from "@/components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallState =
  | "unsupported" // no signal yet (or truly unsupported browser)
  | "installable" // Chromium fired beforeinstallprompt
  | "ios" // iOS Safari — manual Add to Home Screen
  | "installed"; // already running standalone

function subscribeDisplayMode(onChange: () => void) {
  const mql = window.matchMedia("(display-mode: standalone)");
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function isStandaloneNow() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as { standalone?: boolean }).standalone))
  );
}

const subscribeNever = () => () => {};
const isIosNow = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const serverFalse = () => false;

/**
 * "Install AdvertsAI" card for Settings — quiet, never interrupts.
 * Chromium: uses the captured beforeinstallprompt event.
 * iOS Safari: shows the manual Add to Home Screen steps (the only iOS path).
 */
export function InstallPrompt() {
  const standalone = useSyncExternalStore(
    subscribeDisplayMode,
    isStandaloneNow,
    serverFalse,
  );
  const isIos = useSyncExternalStore(subscribeNever, isIosNow, serverFalse);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const state: InstallState =
    standalone || accepted
      ? "installed"
      : deferred
        ? "installable"
        : isIos
          ? "ios"
          : "unsupported";

  return (
    <Card>
      <CardHeader
        title="Install AdvertsAI"
        description="Add AdvertsAI to your home screen for a full-screen app experience."
      />
      <div className="px-5 py-4">
        {state === "installed" && (
          <p className="text-sm text-success">
            ✓ You&rsquo;re using the installed app.
          </p>
        )}
        {state === "installable" && (
          <Button
            onClick={async () => {
              if (!deferred) return;
              await deferred.prompt();
              const { outcome } = await deferred.userChoice;
              if (outcome === "accepted") setAccepted(true);
              setDeferred(null);
            }}
          >
            Install AdvertsAI
          </Button>
        )}
        {state === "ios" && (
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
            <li>
              Open AdvertsAI in <span className="font-medium">Safari</span>
            </li>
            <li>
              Tap the <span className="font-medium">Share</span> button
            </li>
            <li>
              Choose <span className="font-medium">Add to Home Screen</span>
            </li>
          </ol>
        )}
        {state === "unsupported" && (
          <p className="text-sm text-muted">
            Your browser will offer installation when supported (Chrome, Edge,
            and other Chromium browsers on desktop and Android; on iPhone use
            Safari&rsquo;s Share → Add to Home Screen).
          </p>
        )}
      </div>
    </Card>
  );
}
