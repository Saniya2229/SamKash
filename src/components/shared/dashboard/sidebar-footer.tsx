"use client";

import { cn } from "@/src/lib/utils";
import { Wallet } from "lucide-react";

interface SidebarFooterProps {
  creditsLeft: number;
  creditsAllowed: number;
  collapsed?: boolean;
}

export function SidebarFooter({
  creditsLeft,
  creditsAllowed,
  collapsed = false,
}: SidebarFooterProps) {
  const ratio =
    creditsAllowed > 0
      ? Math.min(100, Math.max(0, (creditsLeft / creditsAllowed) * 100))
      : 0;
  const isEmpty = creditsLeft <= 0;
  const isLow = !isEmpty && ratio <= 10;

  if (collapsed) {
    return (
      <div className="mt-auto flex flex-col items-center gap-3 border-t border-border/60 pt-4">
        <div
          title={`${creditsLeft} / ${creditsAllowed} Credits`}
          className="flex size-9 items-center justify-center rounded-lg border border-border/60 bg-background/40 text-muted-foreground"
        >
          <Wallet className="size-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-auto border-t border-border/60 pt-4">
      <div className="rounded-xl border border-border/60 bg-background/40 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wallet className="size-3.5" />
            Usage Limit
          </span>
          <span
            className={cn(
              "text-xs font-semibold tabular-nums text-foreground",
              isLow && "text-amber-500",
              isEmpty && "text-destructive",
            )}
          >
            {creditsLeft} / {creditsAllowed} Credits
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Credits remaining"
          aria-valuemin={0}
          aria-valuemax={creditsAllowed}
          aria-valuenow={Math.max(0, creditsLeft)}
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full bg-primary transition-[width] duration-500",
              isLow && "bg-amber-500",
              isEmpty && "bg-destructive",
            )}
            style={{ width: `${ratio}%` }}
          />
        </div>
      </div>
    </div>
  );
}
