"use client";

import { cn } from "@/src/lib/utils";
import { Brain, ChevronDown } from "lucide-react";
import * as React from "react";

interface ThinkingBlockProps {
  text: string;
  /** True while the model is still sending its reasoning. */
  active: boolean;
  durationMs?: number;
}

function formatDuration(ms?: number) {
  if (!ms || ms < 1000) return "a moment";
  return `${Math.round(ms / 1000)}s`;
}

export function ThinkingBlock({ text, active, durationMs }: ThinkingBlockProps) {
  const [open, setOpen] = React.useState(false);
  const panelId = React.useId();

  return (
    <div className="mb-3 rounded-xl border border-border/60 bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <Brain
          className={cn(
            "h-4 w-4 shrink-0 text-primary",
            active && "motion-safe:animate-pulse",
          )}
        />
        <span className="flex-1 font-medium">
          {active ? "Thinking…" : `Thought for ${formatDuration(durationMs)}`}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="scrollbar-thin max-h-64 overflow-y-auto border-t border-border/50 px-3 py-2.5 text-sm italic leading-relaxed whitespace-pre-wrap text-muted-foreground animate-in fade-in duration-150"
        >
          {text}
        </div>
      )}
    </div>
  );
}
