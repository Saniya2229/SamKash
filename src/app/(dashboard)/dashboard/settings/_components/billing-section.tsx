"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { PLAN_TIER_ORDER } from "@/src/constants";
import {
  cancelSubscription,
  changePlan,
  resumeSubscription,
  syncSubscriptionAfterCheckout,
} from "@/src/lib/actions/stripe";
import { StripePlan } from "@/src/lib/stripe/plan-types";
import { cn } from "@/src/lib/utils";
import { ArrowDown, Check, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

interface BillingSectionProps {
  planType: string;
  planLabel: string;
  creditsLeft: number;
  creditsAllowed: number;
  plans: StripePlan[];
  cancelAt: string | null;
}

function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(isoDate));
}

function formatPrice(amount: number | null, currency: string) {
  if (amount === null) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function getPlanTier(planType: string, plans: StripePlan[]) {
  const knownTier = PLAN_TIER_ORDER[planType];
  if (knownTier !== undefined) return knownTier;

  // Unknown plan_type in Stripe metadata: rank it by price (plans are sorted cheapest first).
  const index = plans.findIndex((plan) => plan.planType === planType);
  return index === -1 ? 0 : index + 1;
}

function cleanBillingQueryParams() {
  const params = new URLSearchParams(window.location.search);
  params.delete("billing");
  params.set("tab", "billing");
  window.history.replaceState(
    null,
    "",
    `/dashboard/settings?${params.toString()}`,
  );
}

export function BillingSection({
  planType,
  planLabel,
  creditsLeft,
  creditsAllowed,
  plans,
  cancelAt,
}: BillingSectionProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const billingStatus = searchParams.get("billing");
  const [pendingPriceId, setPendingPriceId] = React.useState<string | null>(
    null,
  );
  const [confirmPlan, setConfirmPlan] = React.useState<StripePlan | null>(null);
  const [isManualSyncing, setIsManualSyncing] = React.useState(false);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [isUpdatingCancel, setIsUpdatingCancel] = React.useState(false);
  // undefined = nothing changed here yet, so follow the value from the server.
  const [cancelAtOverride, setCancelAtOverride] = React.useState<
    string | null | undefined
  >(undefined);
  const endDate = cancelAtOverride !== undefined ? cancelAtOverride : cancelAt;
  const [hasSyncedCheckout, setHasSyncedCheckout] = React.useState(false);
  const hasHandledBillingRef = React.useRef(false);

  const isSyncingAfterCheckout =
    (billingStatus === "success" && !hasSyncedCheckout) || isManualSyncing;
  const currentTier = getPlanTier(planType, plans);

  React.useEffect(() => {
    if (hasHandledBillingRef.current) return;

    if (billingStatus === "success") {
      hasHandledBillingRef.current = true;

      void (async () => {
        const result = await syncSubscriptionAfterCheckout();

        if (result.success) {
          toast.success("Subscription activated successfully.");
          cleanBillingQueryParams();
          router.refresh();
        } else {
          toast.error(
            result.error ??
              "Payment succeeded, but your plan could not be synced yet.",
          );
          cleanBillingQueryParams();
        }

        setHasSyncedCheckout(true);
      })();
    }

    if (billingStatus === "cancelled") {
      hasHandledBillingRef.current = true;
      toast.message("Checkout cancelled.");
      cleanBillingQueryParams();
    }
  }, [billingStatus, router]);

  const handlePlanChange = async (plan: StripePlan) => {
    try {
      setPendingPriceId(plan.priceId);
      const isDowngrade = getPlanTier(plan.planType, plans) < currentTier;
      const result = await changePlan(plan.priceId);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      if ("url" in result && result.url) {
        window.location.assign(result.url);
        return;
      }

      if ("upgraded" in result && result.upgraded) {
        setConfirmPlan(null);
        toast.success(
          isDowngrade
            ? "Plan downgraded successfully."
            : "Plan upgraded successfully.",
        );
        router.refresh();
      }
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed to change plan.",
      );
    } finally {
      setPendingPriceId(null);
    }
  };

  const handleCancelChange = async (cancel: boolean) => {
    setIsUpdatingCancel(true);

    try {
      const result = cancel
        ? await cancelSubscription()
        : await resumeSubscription();

      if (result.success) {
        setCancelAtOverride(result.cancelAt);
        setConfirmCancel(false);
        toast.success(
          cancel
            ? "Subscription cancelled. You can resume it any time before the billing period ends."
            : "Subscription resumed. Your plan will renew as usual.",
        );
        router.refresh();
      } else {
        setConfirmCancel(false);
        toast.error(result.error);
        router.refresh();
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not update your subscription. Please try again.");
    } finally {
      setIsUpdatingCancel(false);
    }
  };

  const isPaidSubscriber = planType !== "free";

  // Cancelled but not ended yet: shown as Free, and picking a plan restarts
  // the existing subscription (no new checkout).
  const isRestart = !isPaidSubscriber && endDate !== null;

  const confirmIsDowngrade =
    confirmPlan !== null &&
    isPaidSubscriber &&
    getPlanTier(confirmPlan.planType, plans) < currentTier;

  if (isSyncingAfterCheckout) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Activating your subscription...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/70 p-5 backdrop-blur-sm">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-primary/15 blur-2xl"
        />
        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Current plan
              </p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {planLabel}
              </p>
            </div>
            <Badge variant="secondary" className="h-6 px-3 text-xs">
              {planLabel}
            </Badge>
          </div>
          <div className="flex items-center justify-between border-t border-border/40 pt-4 text-sm">
            <p className="text-muted-foreground">Available message credits</p>
            <span className="font-mono text-base font-bold tabular-nums text-foreground">
              {creditsLeft} / {creditsAllowed}
            </span>
          </div>
          {(isPaidSubscriber || endDate) && (
            <div className="flex flex-col gap-3 border-t border-border/40 pt-4 sm:flex-row sm:items-center sm:justify-between">
              {endDate ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Your subscription is cancelled and ends on{" "}
                    <strong className="font-medium text-foreground">
                      {formatDate(endDate)}
                    </strong>
                    . Resume it to get your plan back.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUpdatingCancel}
                    onClick={() => void handleCancelChange(false)}
                    className="h-8 shrink-0 cursor-pointer rounded-full px-4"
                  >
                    {isUpdatingCancel ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Resume subscription"
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Want to stop? You keep your plan until the end of the
                    billing period.
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmCancel(true)}
                    className="h-8 shrink-0 cursor-pointer rounded-full px-4"
                  >
                    Cancel subscription
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Available plans
          </h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isRestart
              ? "Pick a plan to restart your subscription. Stripe charges the prorated difference to your saved card."
              : isPaidSubscriber
                ? "Plan changes apply instantly. Upgrades charge the prorated difference to your saved card; a downgrade credits the unused time to your account."
                : "Choose a plan to get started. You'll complete payment on Stripe checkout."}
          </p>
        </div>

        {plans.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border/60 py-8 text-center text-sm text-muted-foreground">
            No paid plans are configured in Stripe yet.
          </p>
        ) : (
          <div className="grid gap-6 pt-3 sm:grid-cols-2">
            {plans.map((plan) => {
              const isCurrent = plan.planType === planType;
              const planTier = getPlanTier(plan.planType, plans);
              const canUpgrade = planTier > currentTier;
              const canDowngrade = isPaidSubscriber && planTier < currentTier;
              const isPending = pendingPriceId === plan.priceId;

              return (
                <div
                  key={plan.priceId}
                  className="group relative rounded-2xl bg-border/70 p-px transition-transform duration-300 hover:-translate-y-0.5 focus-within:-translate-y-0.5"
                >
                  <div
                    aria-hidden
                    className="absolute inset-0 overflow-hidden rounded-2xl"
                  >
                    <span
                      className={cn(
                        "absolute left-1/2 top-1/2 aspect-square w-[220%] bg-[conic-gradient(from_0deg,transparent_0_50%,color-mix(in_oklab,var(--primary)_90%,white)_85%,transparent_100%)] transition-opacity duration-500 motion-safe:animate-[sk-beam_5s_linear_infinite]",
                        isCurrent
                          ? "opacity-60"
                          : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                      )}
                    />
                  </div>

                  {isCurrent && (
                    <Badge
                      variant="outline"
                      className="absolute left-1/2 top-0 z-10 h-6 -translate-x-1/2 -translate-y-1/2 bg-background px-3 text-xs font-medium"
                    >
                      Current
                    </Badge>
                  )}

                  <div className="relative flex h-full flex-col rounded-[15px] bg-card p-6">
                    <h4 className="font-mono text-xs font-medium uppercase leading-relaxed tracking-[0.16em] text-muted-foreground">
                      {plan.name}
                    </h4>
                    <div className="my-4 h-px bg-border/60" />

                    <div className="flex items-end gap-2">
                      <p className="text-4xl font-semibold tracking-tight text-foreground">
                        {formatPrice(plan.amount, plan.currency)}
                      </p>
                      {plan.interval && (
                        <p className="pb-1.5 text-sm text-muted-foreground">
                          per {plan.interval}
                        </p>
                      )}
                    </div>

                    {plan.description && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {plan.description}
                      </p>
                    )}

                    <div className="mt-5 flex items-center">
                      {isCurrent ? (
                        <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500/10 px-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                          <Check className="h-4 w-4" />
                          Active
                        </span>
                      ) : canUpgrade ? (
                        <Button
                          size="sm"
                          onClick={() => setConfirmPlan(plan)}
                          disabled={pendingPriceId !== null}
                          className="h-9 cursor-pointer rounded-full px-5 text-sm"
                        >
                          {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Sparkles className="mr-1.5 h-4 w-4" />
                              Upgrade
                            </>
                          )}
                        </Button>
                      ) : canDowngrade ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmPlan(plan)}
                          disabled={pendingPriceId !== null}
                          className="h-9 cursor-pointer rounded-full px-5 text-sm"
                        >
                          {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <ArrowDown className="mr-1.5 h-4 w-4" />
                              Downgrade
                            </>
                          )}
                        </Button>
                      ) : (
                        <span className="text-sm text-muted-foreground/60">
                          —
                        </span>
                      )}
                    </div>

                    <ul className="mt-6 divide-y divide-border/50 border-t border-border/50">
                      <li className="flex items-center gap-3 py-3 text-sm text-foreground">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50">
                          <Check className="h-3 w-3 text-primary" />
                        </span>
                        {plan.creditsAllowed} message credits / month
                      </li>
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        onClick={async () => {
          setIsManualSyncing(true);
          const result = await syncSubscriptionAfterCheckout();
          setIsManualSyncing(false);
          if (result.success) {
            toast.success("Subscription synced successfully.");
            router.refresh();
          } else {
            toast.error(result.error ?? "No active subscription found.");
          }
        }}
        className="mx-auto flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm text-muted-foreground hover:text-foreground"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Refresh plan status
      </Button>

      <AlertDialog
        open={confirmCancel}
        onOpenChange={(open) => {
          if (!open && !isUpdatingCancel) {
            setConfirmCancel(false);
          }
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel subscription?</AlertDialogTitle>
            <AlertDialogDescription
              render={<div className="space-y-2 text-left" />}
            >
              <p>
                Your <strong>{planLabel}</strong> subscription will be cancelled
                and you move to the Free plan right away. You won&apos;t be
                charged again.
              </p>
              <p className="text-sm">
                Unused time on the paid plan is not refunded. You can resume
                before the billing period ends to get your plan back.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isUpdatingCancel}
              className="cursor-pointer"
            >
              Keep plan
            </AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={isUpdatingCancel}
              className="cursor-pointer"
              onClick={() => void handleCancelChange(true)}
            >
              {isUpdatingCancel ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Cancel subscription"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmPlan !== null}
        onOpenChange={(open) => {
          if (!open && pendingPriceId === null) {
            setConfirmPlan(null);
          }
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isPaidSubscriber
                ? confirmIsDowngrade
                  ? "Confirm plan downgrade"
                  : "Confirm plan upgrade"
                : isRestart
                  ? "Restart subscription"
                  : "Continue to checkout"}
            </AlertDialogTitle>
            <AlertDialogDescription
              render={<div className="space-y-2 text-left" />}
            >
              {confirmPlan && (
                <>
                  <p>
                    {isPaidSubscriber ? (
                      <>
                        {confirmIsDowngrade ? "Downgrade" : "Upgrade"} from{" "}
                        <strong>{planLabel}</strong> to{" "}
                        <strong>{confirmPlan.name}</strong>?
                      </>
                    ) : (
                      <>
                        {isRestart
                          ? "Restart your subscription on"
                          : "Subscribe to"}{" "}
                        <strong>{confirmPlan.name}</strong>?
                      </>
                    )}
                  </p>
                  <p className="text-sm">
                    {formatPrice(confirmPlan.amount, confirmPlan.currency)}
                    {confirmPlan.interval ? ` / ${confirmPlan.interval}` : ""}
                    {" · "}
                    {confirmPlan.creditsAllowed} message credits / month
                  </p>
                  <p className="text-sm">
                    {isPaidSubscriber
                      ? confirmIsDowngrade
                        ? "No checkout page. Your plan changes right away and Stripe credits the unused time to your account. Messages already used this period stay counted."
                        : "No checkout page. Stripe will charge the prorated difference to your saved payment method right away."
                      : isRestart
                        ? "No checkout page. Your subscription restarts on this plan and Stripe charges the prorated difference to your saved payment method."
                        : "You'll be redirected to Stripe to enter your payment details."}
                  </p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={pendingPriceId !== null}
              className="cursor-pointer"
            >
              Cancel
            </AlertDialogCancel>
            <Button
              disabled={pendingPriceId !== null || confirmPlan === null}
              className="cursor-pointer"
              onClick={() => {
                if (confirmPlan) {
                  void handlePlanChange(confirmPlan);
                }
              }}
            >
              {pendingPriceId !== null ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Processing...
                </>
              ) : isPaidSubscriber ? (
                confirmIsDowngrade ? (
                  "Confirm downgrade"
                ) : (
                  "Confirm upgrade"
                )
              ) : isRestart ? (
                "Restart subscription"
              ) : (
                "Continue to Stripe"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
