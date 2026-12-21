"use client";

import { BrandLogo } from "@/src/components/shared/brand/brand-logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { CREDITS_CONSUMED_EVENT, PROJECT_NAME } from "@/src/constants";
import { cn } from "@/src/lib/utils";
import { BookMarked } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SidebarFooter } from "./sidebar-footer";
import { WorkspaceSelector } from "./workspace-selector";

interface SidebarProps {
  user: {
    id: string;
    email: string | undefined;
    fullName: string;
    avatarUrl: string;
  };
  subscription:
    | {
        planType: string;
        status: string | null;
        creditsAllowed: number;
        creditsUsed: number;
        stripeCustomerId: string | null;
      }
    | undefined;
  workspaces: {
    id: string;
    name: string;
    profileId: string;
    created_at: Date | null;
  }[];
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function AppSidebar({
  subscription,
  workspaces,
  collapsed,
  mobileOpen,
  onMobileOpenChange,
}: SidebarProps) {
  const pathname = usePathname();
  const creditsAllowed = subscription?.creditsAllowed ?? 10;
  const searchParams = useSearchParams();
  const serverCreditsUsed = subscription?.creditsUsed ?? 0;
  const [creditsUsed, setCreditsUsed] = useState(serverCreditsUsed);
  const [lastServerCreditsUsed, setLastServerCreditsUsed] =
    useState(serverCreditsUsed);

  // The server value is the source of truth. When fresh props arrive (for
  // example after "Refresh plan status" or a chat reply calls router.refresh),
  // drop the local +1 counter and show exactly what the database says.
  if (serverCreditsUsed !== lastServerCreditsUsed) {
    setLastServerCreditsUsed(serverCreditsUsed);
    setCreditsUsed(serverCreditsUsed);
  }

  useEffect(() => {
    const handleCreditsConsumed = () => {
      setCreditsUsed((prev) => prev + 1);
    };

    window.addEventListener(CREDITS_CONSUMED_EVENT, handleCreditsConsumed);

    return () => {
      window.removeEventListener(CREDITS_CONSUMED_EVENT, handleCreditsConsumed);
    };
  }, []);

  const queryWorkspaceId = searchParams.get("workspaceId") || "";

  const creditsLeft = Math.max(creditsAllowed - creditsUsed, 0);

  const isSelectedValid = workspaces?.some((ws) => ws.id === queryWorkspaceId);
  const activeWorkspace = isSelectedValid ? queryWorkspaceId : "";

  const promptsHref = activeWorkspace
    ? `/dashboard/prompts?workspaceId=${activeWorkspace}`
    : "/dashboard/prompts";
  const promptsActive = pathname === "/dashboard/prompts";

  const renderPanel = (isCollapsed: boolean) => (
    <div className="flex h-full min-h-0 flex-col px-3 py-5 text-card-foreground">
      <Link
        href={"/"}
        aria-label={PROJECT_NAME}
        className={cn(
          "flex items-center border-b border-border/60 pb-5 transition-opacity hover:opacity-80",
          isCollapsed ? "justify-center" : "px-2",
        )}
      >
        {isCollapsed ? (
          <BrandLogo size={36} showName={false} />
        ) : (
          <BrandLogo
            size={36}
            nameClassName="text-base font-bold tracking-tight text-foreground"
          />
        )}
      </Link>

      <WorkspaceSelector
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        collapsed={isCollapsed}
      />

      <Link
        href={promptsHref}
        title={isCollapsed ? "Prompts Library" : undefined}
        aria-label={isCollapsed ? "Prompts Library" : undefined}
        className={cn(
          "mt-4 flex h-10 shrink-0 items-center rounded-xl border border-transparent text-sm transition-colors",
          isCollapsed ? "mx-auto size-10 justify-center" : "gap-2.5 px-3",
          promptsActive
            ? "border-primary/25 bg-primary/10 font-medium text-foreground"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        <BookMarked className="size-4" />
        {!isCollapsed && <span>Prompts Library</span>}
      </Link>

      <div className="mt-4" />
      <SidebarFooter
        creditsLeft={creditsLeft}
        creditsAllowed={creditsAllowed}
        collapsed={isCollapsed}
      />
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "relative hidden h-full shrink-0 border-r border-border/60 bg-card/70 backdrop-blur-xl transition-[width] duration-300 ease-out selection:bg-accent lg:block",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        {renderPanel(collapsed)}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-[18rem] max-w-[85vw] gap-0 bg-card p-0 sm:max-w-[18rem] lg:hidden"
        >
          <SheetTitle className="sr-only">{PROJECT_NAME} navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Workspaces, prompts library and account
          </SheetDescription>
          {renderPanel(false)}
        </SheetContent>
      </Sheet>
    </>
  );
}
