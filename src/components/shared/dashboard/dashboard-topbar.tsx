"use client";

import { ModeToggle } from "@/src/components/ui/theme-toggle";
import { cn } from "@/src/lib/utils";
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { UserMenu } from "./user-menu";

type TopbarProps = {
  user: { email: string | undefined; fullName: string; avatarUrl: string };
  planType: string;
  workspaces: { id: string; name: string }[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenMobileNav: () => void;
};

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-card/60 text-muted-foreground transition-colors hover:border-primary/30 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

export function DashboardTopbar({
  user,
  planType,
  workspaces,
  collapsed,
  onToggleCollapsed,
  onOpenMobileNav,
}: TopbarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const workspaceId = searchParams.get("workspaceId") ?? "";
  const workspaceName = workspaces.find((w) => w.id === workspaceId)?.name;

  let current: string | null = null;
  if (pathname.startsWith("/dashboard/chat")) current = "Chat";
  else if (pathname.startsWith("/dashboard/prompts"))
    current = "Prompts Library";
  else if (pathname.startsWith("/dashboard/settings")) current = "Settings";
  else if (workspaceName) current = workspaceName;

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/50 bg-background/50 px-3 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Open navigation menu"
        className={cn(iconButton, "lg:hidden")}
      >
        <Menu className="size-4" />
      </button>

      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={cn(iconButton, "hidden lg:inline-flex")}
      >
        {collapsed ? (
          <PanelLeftOpen className="size-4" />
        ) : (
          <PanelLeftClose className="size-4" />
        )}
      </button>

      <nav
        aria-label="Breadcrumb"
        className="ml-1 flex min-w-0 items-center gap-1.5 text-sm"
      >
        {current ? (
          <>
            <Link
              href="/dashboard"
              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" />
            <span
              aria-current="page"
              className="truncate font-medium text-foreground"
            >
              {current}
            </span>
          </>
        ) : (
          <span aria-current="page" className="font-medium text-foreground">
            Dashboard
          </span>
        )}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <ModeToggle />
        <UserMenu user={user} planType={planType} variant="avatar" />
      </div>
    </header>
  );
}
