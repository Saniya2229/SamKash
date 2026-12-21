"use client";

import { cn } from "@/src/lib/utils";
import { Activity, Trash2, X } from "lucide-react";
import * as React from "react";
import type { AgUiEventLog } from "./agui-event-log";

function chipClass(type: string) {
  if (type === "RUN_ERROR") {
    return "bg-destructive/10 text-destructive border-destructive/30";
  }
  if (type.startsWith("RUN_")) {
    return "bg-primary/10 text-primary border-primary/30";
  }
  if (type.startsWith("TEXT_")) {
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
  }
  if (type.startsWith("REASONING_")) {
    return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30";
  }
  if (type.startsWith("TOOL_")) {
    return "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30";
  }
  return "bg-muted text-muted-foreground border-border";
}

interface AgUiEventsPanelProps {
  log: AgUiEventLog;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AgUiEventsPanel({
  log,
  open,
  onOpenChange,
}: AgUiEventsPanelProps) {
  const entries = React.useSyncExternalStore(
    log.subscribe,
    log.getSnapshot,
    log.getSnapshot,
  );
  const listRef = React.useRef<HTMLDivElement>(null);
  const stickRef = React.useRef(true);

  React.useEffect(() => {
    const list = listRef.current;
    if (open && list && stickRef.current) list.scrollTop = list.scrollHeight;
  }, [entries, open]);

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;
    stickRef.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-pressed={open}
        className={cn(
          "absolute right-3 top-2 z-20 inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium shadow-sm backdrop-blur transition-colors sm:right-6",
          open
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-border/60 bg-card/70 text-muted-foreground hover:text-foreground",
        )}
      >
        <Activity className="h-3.5 w-3.5" />
        AG-UI events
      </button>

      {open && (
        <section
          aria-label="AG-UI events"
          className="fixed inset-x-3 top-[11rem] z-30 flex max-h-[calc(100dvh-22rem)] min-h-40 flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200 sm:inset-x-auto sm:right-6 sm:w-[26rem]"
        >
          <header className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5">
            <Activity className="h-4 w-4 text-primary" />
            <h3 className="flex-1 text-sm font-semibold">
              AG-UI events
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {entries.length} rows
              </span>
            </h3>
            <button
              type="button"
              onClick={log.clear}
              aria-label="Clear events"
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close events panel"
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div
            ref={listRef}
            onScroll={handleScroll}
            className="scrollbar-thin flex-1 space-y-1.5 overflow-y-auto p-3"
          >
            {entries.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Send a message to see the live event stream.
              </p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-start gap-x-2 gap-y-0.5 text-xs leading-5"
                >
                  <span className="w-12 shrink-0 pt-0.5 text-right font-mono text-muted-foreground">
                    +{entry.at}ms
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-md border px-1.5 py-px font-mono text-xs font-medium",
                      chipClass(entry.type),
                    )}
                  >
                    {entry.type}
                    {entry.count > 1 && ` ×${entry.count}`}
                  </span>
                  <span className="min-w-[9rem] flex-1 break-words text-muted-foreground">
                    {entry.summary}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </>
  );
}
