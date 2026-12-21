"use server";

import { getAuthenticatedUser } from "@/src/lib/actions/ownership";
import { getAppOrigin, getStripe } from "@/src/lib/stripe/client";
import { getSubscriptionAction } from "@/src/lib/stripe/subscription-status";
import {
  ensureStripeCustomer,
  resetToFreePlan,
  syncSubscriptionFromStripe,
} from "@/src/lib/stripe/sync-subscriptions";
import { getStripePlans } from "@/src/lib/stripe/plans";
import { getSubscriptionPeriodEnd } from "@/src/lib/stripe/utils";
import {
  FREE_PLAN_CREDITS,
  getOrCreateSubscription,
} from "@/src/lib/subscription/credits";
import { revalidatePath } from "next/cache";
import Stripe from "stripe";

const billingSettingsPath = "/dashboard/settings?tab=billing";

function isMissingSubscriptionError(error: unknown) {
  return (
    error instanceof Stripe.errors.StripeError &&
    error.code === "resource_missing"
  );
}

// Our database says "paid" but Stripe no longer has an active subscription
// (e.g. cancelled/deleted in the Stripe dashboard while no webhook was listening).
// Returns true when the account was moved back to the free plan.
async function moveToFreeIfSubscriptionEnded(
  profileId: string,
  local: { stripeSubscriptionId: string | null; planType: string },
) {
  if (!local.stripeSubscriptionId) return false;

  try {
    const stripeSubscription = await getStripe().subscriptions.retrieve(
      local.stripeSubscriptionId,
    );

    if (getSubscriptionAction(stripeSubscription.status) !== "free") {
      return false;
    }
  } catch (error) {
    if (!isMissingSubscriptionError(error)) throw error;
  }

  await resetToFreePlan(profileId);
  return true;
}

export async function changePlan(priceId: string) {
  try {
    const user = await getAuthenticatedUser();
    const stripe = getStripe();

    // Only plans that are shown on the billing page can be bought.
    const availablePlans = await getStripePlans();

    if (!availablePlans.some((plan) => plan.priceId === priceId)) {
      throw new Error("This plan is not available.");
    }

    const origin = await getAppOrigin();
    let currentSubscription = await getOrCreateSubscription(user.id);

    // Our copy says "paid" but Stripe no longer has that subscription: start fresh on the free plan.
    if (await moveToFreeIfSubscriptionEnded(user.id, currentSubscription)) {
      currentSubscription = await getOrCreateSubscription(user.id);
    }

    // A cancelled subscription (shown as Free) still exists until its period
    // ends: change it in place instead of opening a second checkout.
    if (currentSubscription.stripeSubscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(
        currentSubscription.stripeSubscriptionId,
      );

      const subscriptionItem = subscription.items.data[0];

      if (!subscriptionItem) {
        throw new Error("No Subscription item found to change");
      }

      if (subscriptionItem.price.id === priceId) {
        if (!getScheduledEnd(subscription)) {
          throw new Error("You are already on this plan.");
        }

        // Cancelled but not ended yet: choosing the same plan again restarts it.
        const restartedSubscription = await stripe.subscriptions.update(
          currentSubscription.stripeSubscriptionId,
          { cancel_at_period_end: false },
        );

        await syncSubscriptionFromStripe(user.id, restartedSubscription);

        revalidatePath("/dashboard");
        revalidatePath("/dashboard/settings");

        return { upgraded: true as const };
      }

      const subscriptionItemId = subscriptionItem.id;

      const updatedSubscription = await stripe.subscriptions.update(
        currentSubscription.stripeSubscriptionId,
        {
          items: [{ id: subscriptionItemId, price: priceId }],
          cancel_at_period_end: false,
          proration_behavior: "always_invoice",
          payment_behavior: "error_if_incomplete",
        },
      );

      await syncSubscriptionFromStripe(user.id, updatedSubscription);

      revalidatePath("/dashboard");
      revalidatePath("/dashboard/settings");

      return { upgraded: true as const };
    }

    const customerId = await ensureStripeCustomer(user.id, user.email);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      client_reference_id: user.id,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}${billingSettingsPath}&billing=success`,
      cancel_url: `${origin}${billingSettingsPath}&billing=cancelled`,
      metadata: {
        profileId: user.id,
      },
      subscription_data: {
        metadata: {
          profileId: user.id,
        },
      },
    });

    if (!session.url) {
      throw new Error("Failed to create stripe checkout session");
    }

    return { url: session.url };
  } catch (error) {
    console.error("Error changing plan", error);

    // Returned (not thrown) so the real message also reaches the browser in production.
    return {
      error:
        error instanceof Error && error.message
          ? error.message
          : "Failed to change plan.",
    };
  }
}

export async function syncSubscriptionAfterCheckout() {
  try {
    const user = await getAuthenticatedUser();
    const stripe = getStripe();

    const localSubscription = await getOrCreateSubscription(user.id);

    const customerId = await ensureStripeCustomer(user.id, user.email);

    const subscriptionLists = await Promise.all(
      (["active", "trialing"] as const).map((status) =>
        stripe.subscriptions.list({
          customer: customerId,
          status,
          limit: 1,
        }),
      ),
    );

    const stripeSubscription =
      subscriptionLists.find((list) => list.data.length > 0)?.data[0] ?? null;

    if (!stripeSubscription) {
      if (await moveToFreeIfSubscriptionEnded(user.id, localSubscription)) {
        revalidatePath("/dashboard");
        revalidatePath("/dashboard/settings");

        return {
          success: true as const,
          planType: "free",
          creditsAllowed: FREE_PLAN_CREDITS,
        };
      }

      return {
        success: false,
        error: "No active stripe subscription found for this account",
      };
    }

    const updated = await syncSubscriptionFromStripe(
      user.id,
      stripeSubscription,
      { resetCreditsUsed: "if-changed" },
    );

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return {
      success: true as const,
      planType: updated.planType,
      creditsAllowed: updated.creditsAllowed,
    };
  } catch (error) {
    console.error("Error syncing subscription after checkout", error);

    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Failed to sync subscription after checkout",
    };
  }
}

// When a paid subscription is set to end, returns that end date (ISO string); otherwise null.
function getScheduledEnd(subscription: Stripe.Subscription) {
  if (subscription.cancel_at) {
    return new Date(subscription.cancel_at * 1000).toISOString();
  }

  if (subscription.cancel_at_period_end) {
    return getSubscriptionPeriodEnd(subscription)?.toISOString() ?? null;
  }

  return null;
}

export async function getSubscriptionCancelAt() {
  try {
    const user = await getAuthenticatedUser();
    const subscription = await getOrCreateSubscription(user.id);

    if (!subscription.stripeSubscriptionId) {
      return null;
    }

    const stripeSubscription = await getStripe().subscriptions.retrieve(
      subscription.stripeSubscriptionId,
    );

    return getScheduledEnd(stripeSubscription);
  } catch (error) {
    // Subscription no longer exists in Stripe: nothing is scheduled, and that is not an error.
    if (!isMissingSubscriptionError(error)) {
      console.error("Error reading subscription end date", error);
    }
    return null;
  }
}

async function setCancelAtPeriodEnd(cancel: boolean) {
  try {
    const user = await getAuthenticatedUser();
    const subscription = await getOrCreateSubscription(user.id);

    if (!subscription.stripeSubscriptionId) {
      return {
        success: false as const,
        error: "You do not have an active paid subscription.",
      };
    }

    if (await moveToFreeIfSubscriptionEnded(user.id, subscription)) {
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/settings");

      return {
        success: false as const,
        error:
          "This subscription has already ended in Stripe, so your account was moved to the Free plan.",
      };
    }

    const stripeSubscription = await getStripe().subscriptions.update(
      subscription.stripeSubscriptionId,
      { cancel_at_period_end: cancel },
    );

    // The plan stays active until the period ends; only keep our copy in step.
    await syncSubscriptionFromStripe(user.id, stripeSubscription);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return {
      success: true as const,
      cancelAt: getScheduledEnd(stripeSubscription),
    };
  } catch (error) {
    console.error("Error updating subscription cancellation", error);

    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Could not update your subscription. Please try again.",
    };
  }
}

export async function cancelSubscription() {
  return setCancelAtPeriodEnd(true);
}

export async function resumeSubscription() {
  return setCancelAtPeriodEnd(false);
}
