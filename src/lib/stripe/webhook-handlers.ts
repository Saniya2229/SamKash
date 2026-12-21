import { db } from "@/src/lib/db";
import { profiles, subscriptions } from "@/src/lib/db/schema";
import { getStripe } from "@/src/lib/stripe/client";
import { getSubscriptionAction } from "@/src/lib/stripe/subscription-status";
import {
  resetToFreePlan,
  syncSubscriptionFromStripe,
} from "@/src/lib/stripe/sync-subscriptions";
import { eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import Stripe from "stripe";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getCustomerId(subscription: Stripe.Subscription) {
  return typeof subscription.customer === "string"
    ? subscription.customer
    : subscription.customer.id;
}

async function findProfileId(subscription: Stripe.Subscription) {
  const row = await db.query.subscriptions.findFirst({
    where: or(
      eq(subscriptions.stripeSubscriptionId, subscription.id),
      eq(subscriptions.stripeCustomerId, getCustomerId(subscription)),
    ),
  });

  if (row) return row.profileId;

  // Checkout stores the profile id on the subscription (see changePlan).
  const metadataProfileId = subscription.metadata?.profileId;
  if (!metadataProfileId || !UUID_PATTERN.test(metadataProfileId)) return null;

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.id, metadataProfileId),
  });

  return profile?.id ?? null;
}

// Always act on Stripe's latest copy: webhook events can arrive late or out of order.
async function getLatestSubscription(eventSubscription: Stripe.Subscription) {
  try {
    return await getStripe().subscriptions.retrieve(eventSubscription.id);
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.code === "resource_missing"
    ) {
      return eventSubscription;
    }
    throw error;
  }
}

export async function handleSubscriptionEvent(
  eventSubscription: Stripe.Subscription,
): Promise<string> {
  const subscription = await getLatestSubscription(eventSubscription);
  const profileId = await findProfileId(subscription);

  if (!profileId) return "ignored: no matching user";

  const action = getSubscriptionAction(subscription.status);

  if (action === "ignore") return `ignored: status ${subscription.status}`;

  if (action === "sync") {
    // "if-changed": credits reset only for a new plan / new billing period, so
    // replaying the same event never hands out extra credits.
    await syncSubscriptionFromStripe(profileId, subscription, {
      resetCreditsUsed: "if-changed",
    });
    revalidatePath("/dashboard", "layout");
    return "synced";
  }

  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
  });

  // Already on the free plan: nothing to do (also makes replays harmless).
  if (!existing?.stripeSubscriptionId && existing?.planType === "free") {
    return "ignored: already on free plan";
  }

  // Late event for an older subscription while the user has a newer one: keep the newer plan.
  if (
    existing?.stripeSubscriptionId &&
    existing.stripeSubscriptionId !== subscription.id
  ) {
    return "ignored: event is for an older subscription";
  }

  await resetToFreePlan(profileId);
  revalidatePath("/dashboard", "layout");
  return "moved to free plan";
}

export async function handleStripeEvent(event: Stripe.Event): Promise<string> {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return handleSubscriptionEvent(event.data.object);
    default:
      return `ignored: ${event.type}`;
  }
}
