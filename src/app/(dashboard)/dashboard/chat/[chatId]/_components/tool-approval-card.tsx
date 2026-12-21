"use client";

import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { BookMarked, Check, Loader2, X } from "lucide-react";
import Link from "next/link";
import * as React from "react";

export type ToolCallStatus =
  | "pending"
  | "saving"
  | "saved"
  | "dismissed"
  | "invalid";

export interface SavePromptCardProps {
  workspaceId: string;
  title?: string;
  content?: string;
  category?: string;
  status: ToolCallStatus;
  error?: string;
  onApprove: () => void;
  onDismiss: () => void;
}

export function SavePromptCard({
  workspaceId,
  title,
  content,
  category,
  status,
  error,
  onApprove,
  onDismiss,
}: SavePromptCardProps) {
  const busy = status === "saving";

  return (
    <div
      className={cn(
        "mt-3 w-full max-w-xl overflow-hidden rounded-2xl border bg-card/70 shadow-sm animate-in fade-in slide-in-from-bottom-1 duration-200",
        status === "saved" ? "border-emerald-500/40" : "border-primary/30",
      )}
    >
      <div className="flex items-center gap-2 border-b border-border/50 px-4 py-2.5 text-sm font-medium text-foreground">
        <BookMarked className="h-4 w-4 text-primary" />
        Save to Prompt Library
      </div>

      {status === "invalid" ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">
          The AI asked to save a prompt, but the details were incomplete.
          Please ask again.
        </p>
      ) : (
        <div className="space-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
              {title}
            </p>
            {category && (
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {category}
              </span>
            )}
          </div>
          <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {content}
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/50 px-4 py-2.5">
        {status === "saved" ? (
          <>
            <span className="mr-auto inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-4 w-4" />
              Saved to this workspace
            </span>
            <Link
              href={`/dashboard/prompts?workspaceId=${workspaceId}`}
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              View library
            </Link>
          </>
        ) : status === "dismissed" ? (
          <span className="mr-auto text-sm text-muted-foreground">
            Dismissed. Nothing was saved.
          </span>
        ) : status === "invalid" ? null : (
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={onDismiss}
              disabled={busy}
              className="h-9 rounded-xl px-3 text-sm"
            >
              <X className="mr-1.5 h-4 w-4" />
              Dismiss
            </Button>
            <Button
              type="button"
              onClick={onApprove}
              disabled={busy}
              className="h-9 rounded-xl px-4 text-sm"
            >
              {busy ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-1.5 h-4 w-4" />
              )}
              {busy ? "Saving..." : "Save"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
