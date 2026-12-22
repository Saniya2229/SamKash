import { getSubscriptionCancelAt } from "@/src/lib/actions/stripe";
import { BrandLoader } from "@/src/components/shared/brand/brand-loader";
import { getUserSubscription } from "@/src/lib/actions/subscription";
import { getUserMetadata } from "@/src/lib/actions/user";
import { getStripePlans } from "@/src/lib/stripe/plans";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SettingsAmbient } from "./_components/settings-ambient";
import { SettingsTabs } from "./_components/settings-tabs";

const planLabels: Record<string, string> = {
  free: "Free Tier",
  pro: "Pro",
  pro_plus: "Pro Plus",
  enterprise: "Enterprise",
};

async function SettingsContent() {
  await connection();

  const [user, subscription, plans, cancelAt] = await Promise.all([
    getUserMetadata(),
    getUserSubscription(),
    getStripePlans(),
    getSubscriptionCancelAt(),
  ]);

  if (!user) {
    redirect("/auth/login");
  }

  const creditsAllowed = subscription?.creditsAllowed ?? 0;
  const creditsUsed = subscription?.creditsUsed ?? 0;

  const creditsLeft = Math.max(creditsAllowed - creditsUsed, 0);
  const planType = subscription?.planType ?? "free";
  const planLabel =
    planLabels[planType] ??
    planType
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <div className="h-full min-h-0 overflow-x-hidden overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="relative isolate mx-auto w-full max-w-5xl space-y-8 pb-10 text-foreground animate-in fade-in duration-300">
        <SettingsAmbient />
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            System Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your profile and subscription.
          </p>
        </div>

        <SettingsTabs
          user={{
            id: user.id,
            fullName: user.fullName,
            email: user.email ?? "",
            avatarUrl: user.avatarUrl,
          }}
          planType={planType}
          planLabel={planLabel}
          creditsLeft={creditsLeft}
          creditsAllowed={creditsAllowed}
          plans={plans}
          cancelAt={cancelAt}
        />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<BrandLoader />}>
      <SettingsContent />
    </Suspense>
  );
}
