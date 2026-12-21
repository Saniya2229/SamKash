import { FolderKanban, MessageSquare, Plus, Sparkles } from "lucide-react";

const workspaces = [
  { name: "Startup ideas", active: true },
  { name: "Coding help", active: false },
  { name: "Design notes", active: false },
];

const recentChats = [
  "Habit tracker MVP",
  "Pricing page copy",
  "API error handling",
];

/**
 * Static, decorative mock of the product (not a screenshot, so it follows the
 * light / dark theme automatically). Hidden from assistive tech.
 */
export function HeroPreview() {
  return (
    <div
      aria-hidden
      className="relative mx-auto mt-14 w-full max-w-5xl sm:mt-16"
    >
      {/* soft glow behind the window */}
      <div className="pointer-events-none absolute -inset-x-6 -top-6 bottom-0 -z-10 rounded-[2rem] bg-primary/15 blur-3xl" />

      <div className="overflow-hidden rounded-xl bg-card shadow-2xl shadow-primary/10 ring-1 ring-foreground/10">
        {/* window bar */}
        <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/40 px-4 py-3">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </div>

        <div className="grid min-h-[22rem] md:grid-cols-[14rem_1fr]">
          {/* sidebar */}
          <div className="hidden border-r border-border/60 bg-sidebar p-3 md:block">
            <div className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground">
              <Plus className="size-4" />
              New chat
            </div>

            <p className="mt-5 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Workspaces
            </p>
            <ul className="mt-2 space-y-0.5">
              {workspaces.map((w) => (
                <li
                  key={w.name}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
                    w.active
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <FolderKanban className="size-4 shrink-0" />
                  {w.name}
                </li>
              ))}
            </ul>

            <p className="mt-5 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Recent
            </p>
            <ul className="mt-2 space-y-0.5">
              {recentChats.map((c) => (
                <li
                  key={c}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground"
                >
                  <MessageSquare className="size-4 shrink-0" />
                  <span className="truncate">{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* chat */}
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
              Plan the MVP for a habit tracker app.
            </div>

            <div className="flex max-w-[92%] gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Sparkles className="size-4" />
              </span>
              <div className="min-w-0 space-y-3 text-sm text-foreground/90">
                <p>Here is a focused plan you can ship in two weeks:</p>
                <ol className="list-inside list-decimal space-y-1 text-muted-foreground">
                  <li>Sign up and create a daily habit</li>
                  <li>Check-in screen with a streak counter</li>
                  <li>Weekly summary saved to your workspace</li>
                </ol>
                <div className="rounded-lg border border-border/60 bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
                  <span className="text-primary">POST</span>{" "}
                  /api/habits/check-in
                </div>
                <p className="flex items-center gap-1 text-muted-foreground">
                  Saving to Startup ideas
                  <span className="inline-block h-4 w-0.5 animate-caret-blink bg-primary motion-reduce:animate-none" />
                </p>
              </div>
            </div>

            <div className="mt-auto flex h-11 items-center rounded-xl border border-border bg-background px-4 text-sm text-muted-foreground">
              Ask anything…
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
