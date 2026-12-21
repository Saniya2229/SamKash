"use client";

import { cn } from "@/src/lib/utils";
import { useRouter } from "next/navigation";
import * as React from "react";
import { WorkspaceActions } from "./workspace-actions";
import { WorkspaceCreateModel } from "./workspace-create-model";

interface Workspace {
  id: string;
  name: string;
  profileId: string;
  created_at: Date | null;
}

interface WorkspaceSelectorProps {
  workspaces: Workspace[];
  activeWorkspace: string;
  collapsed?: boolean;
}

export function WorkspaceSelector({
  workspaces,
  activeWorkspace,
  collapsed = false,
}: WorkspaceSelectorProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [targetId, setTargetId] = React.useState<string | null>(null);

  const handleNavigation = (id: string) => {
    setTargetId(id);
    startTransition(() => {
      router.push(`/dashboard?workspaceId=${id}`);
    });
  };

  if (collapsed) {
    return (
      <div className="mt-5 flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto scrollbar-thin">
        {workspaces?.map((ws) => {
          const isActive = activeWorkspace === ws.id;
          return (
            <button
              key={ws.id}
              type="button"
              title={ws.name}
              aria-label={ws.name}
              onMouseEnter={() =>
                router.prefetch(`/dashboard?workspaceId=${ws.id}`)
              }
              onClick={() => handleNavigation(ws.id)}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold uppercase transition-colors",
                isActive
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {ws.name.slice(0, 2)}
            </button>
          );
        })}
        <WorkspaceCreateModel />
      </div>
    );
  }

  return (
    <div className="mt-6 flex min-h-0 flex-1 flex-col px-1">
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground/80">
          Workspaces
        </p>
        <WorkspaceCreateModel />
      </div>

      <div className="scrollbar-thin mt-3 flex-1 space-y-1 overflow-y-auto pr-1 text-card-foreground">
        {workspaces?.length === 0 ? (
          <p className="px-3 py-2 text-sm italic text-muted-foreground/60">
            No workspaces yet.
          </p>
        ) : (
          workspaces?.map((ws) => {
            const isActive = activeWorkspace === ws.id;
            const isSwitching = isPending && targetId === ws.id;

            return (
              <div
                key={ws.id}
                className="group relative flex w-full items-center"
              >
                <button
                  onMouseEnter={() =>
                    router.prefetch(`/dashboard?workspaceId=${ws.id}`)
                  }
                  onClick={() => handleNavigation(ws.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border border-transparent py-2 pl-3 pr-9 text-left text-sm font-medium transition-all duration-200",
                    isActive
                      ? "border-primary/25 bg-primary/10 text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    isSwitching && "opacity-70",
                  )}
                >
                  <span className="truncate">{ws.name}</span>
                </button>

                <div className="absolute right-2 z-10 opacity-100 transition-opacity duration-150 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                  <WorkspaceActions
                    workspace={ws}
                    isActive={isActive}
                    onClearActive={() => handleNavigation("")}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
