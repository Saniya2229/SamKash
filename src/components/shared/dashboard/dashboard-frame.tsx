"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";
import { DashboardTopbar } from "./dashboard-topbar";
import { AppSidebar } from "./sidebar";

type FrameProps = {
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
  children: React.ReactNode;
};

const COLLAPSE_KEY = "samkash:sidebar-collapsed";
const COLLAPSE_EVENT = "samkash:sidebar-collapsed-change";

function subscribe(callback: () => void) {
  window.addEventListener(COLLAPSE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function DashboardFrame({
  user,
  subscription,
  workspaces,
  children,
}: FrameProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const [mobileOpen, setMobileOpen] = useState(false);
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);

  // Close the mobile drawer whenever the route changes (derived during render).
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey);
    setMobileOpen(false);
  }

  const toggleCollapsed = useCallback(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, getSnapshot() ? "0" : "1");
    } catch {
      /* storage unavailable: ignore */
    }
    window.dispatchEvent(new Event(COLLAPSE_EVENT));
  }, []);

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-background text-foreground antialiased">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,color-mix(in_oklab,var(--primary)_28%,transparent),transparent_70%)]"
      />

      <AppSidebar
        user={user}
        subscription={subscription}
        workspaces={workspaces}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <DashboardTopbar
          user={user}
          planType={subscription?.planType ?? "free"}
          workspaces={workspaces}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-6">
          <div className="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
