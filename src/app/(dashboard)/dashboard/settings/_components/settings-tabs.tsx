"use client";

import { StripePlan } from "@/src/lib/stripe/plan-types";
import { cn } from "@/src/lib/utils";
import { CreditCard, User } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BillingSection } from "./billing-section";
import { CreditsRing } from "./settings-ambient";
import { ProfileSettingsForm } from "./profile-settings-form";

type SettingsTab = "profile" | "billing";

interface SettingsTabProps {
  user: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl: string;
  };
  planType: string;
  planLabel: string;
  creditsLeft: number;
  creditsAllowed: number;
  plans: StripePlan[];
  cancelAt: string | null;
}

function getTabFromUrl(): SettingsTab {
  if (typeof window === "undefined") return "profile";
  const params = new URLSearchParams(window.location.search);
  return params.get("tab") === "billing" ? "billing" : "profile";
}

function SettingsTabContent({
  user,
  planType,
  planLabel,
  creditsLeft,
  creditsAllowed,
  plans,
  cancelAt,
}: SettingsTabProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<SettingsTab>(() =>
    searchParams.get("tab") === "billing" ? "billing" : "profile",
  );

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(getTabFromUrl());
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const setTab = (tab: SettingsTab) => {
    setActiveTab(tab);

    const params = new URLSearchParams(window.location.search);

    if (tab === "profile") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }

    params.delete("billing");

    const query = params.toString();

    const url = query ? `/dashboard/settings?${query}` : "/dashboard/settings";
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 space-y-6">
        <div className="relative inline-grid grid-cols-2 rounded-full border border-border/50 bg-muted/30 p-1">
          <span
            aria-hidden
            className={cn(
              "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-background shadow-sm ring-1 ring-border/60 transition-transform duration-300 ease-out",
              activeTab === "billing" && "translate-x-full",
            )}
          />
          <button
            type="button"
            onClick={() => setTab("profile")}
            aria-pressed={activeTab === "profile"}
            className={cn(
              "relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              activeTab === "profile"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <User className="h-4 w-4" />
            Profile
          </button>

          <button
            type="button"
            onClick={() => setTab("billing")}
            aria-pressed={activeTab === "billing"}
            className={cn(
              "relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              activeTab === "billing"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <CreditCard className="h-4 w-4" />
            Billing
          </button>
        </div>

        <div
          className={cn(
            "rounded-2xl border border-border/80 bg-card/80 p-6 shadow-sm backdrop-blur-sm",
            activeTab !== "profile"
              ? "hidden"
              : "animate-in fade-in slide-in-from-bottom-2 duration-300",
          )}
        >
          <ProfileSettingsForm
            userId={user.id}
            initialFullName={user.fullName}
            initialEmail={user.email}
            initialAvatarUrl={user.avatarUrl}
          />
        </div>

        <div
          className={cn(
            activeTab !== "billing"
              ? "hidden"
              : "animate-in fade-in slide-in-from-bottom-2 duration-300",
          )}
        >
          <BillingSection
            planType={planType}
            planLabel={planLabel}
            creditsLeft={creditsLeft}
            creditsAllowed={creditsAllowed}
            plans={plans}
            cancelAt={cancelAt}
          />
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-4 flex flex-col items-center gap-4 rounded-2xl border border-border/60 bg-card/70 p-6 text-center backdrop-blur-sm">
          <CreditsRing
            creditsLeft={creditsLeft}
            creditsAllowed={creditsAllowed}
          />
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Message credits
            </p>
            <p className="text-sm font-medium text-foreground">{planLabel}</p>
          </div>
          {activeTab !== "billing" && (
            <button
              type="button"
              onClick={() => setTab("billing")}
              className="cursor-pointer rounded-full border border-border/60 px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              View plans
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

export function SettingsTabs(props: SettingsTabProps) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">Loading settings...</p>
      }
    >
      <SettingsTabContent {...props} />
    </Suspense>
  );
}
