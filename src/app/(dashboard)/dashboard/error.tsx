"use client";

import { Button, buttonVariants } from "@/src/components/ui/button";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground shadow-sm">
        <TriangleAlert className="size-4" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-semibold tracking-tight">
          Something went wrong
        </h2>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">
          This page could not be loaded. Try again, or go back to your
          dashboard.
        </p>
        {error.digest && (
          <p className="font-mono text-xs text-muted-foreground">
            Error ID: {error.digest}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Try again</Button>
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "outline" })}
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
