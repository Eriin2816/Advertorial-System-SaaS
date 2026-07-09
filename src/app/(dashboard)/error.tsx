"use client";

import { useEffect } from "react";
import { Button, Card } from "@/components/ui";
import { Icon } from "@/components/icons";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Client-side breadcrumb only; server logs carry the full detail.
    console.error("dashboard error boundary", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex justify-center pt-16">
      <Card className="max-w-md px-8 py-10 text-center">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
          <Icon name="warning" className="h-5 w-5" />
        </div>
        <h2 className="font-display text-lg font-bold text-ink">
          Something went wrong
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          The error has been logged. You can retry, or head back to the
          overview.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="secondary" onClick={() => (window.location.href = "/")}>
            Overview
          </Button>
          <Button onClick={reset}>Try again</Button>
        </div>
      </Card>
    </div>
  );
}
