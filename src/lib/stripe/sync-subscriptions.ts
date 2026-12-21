import { db } from "@/src/lib/db";
import { subscriptions } from "@/src/lib/db/schema";
import { getStripe } from "@/src/lib/stripe/client";
import { getSubscriptionPeriodEnd } from "@/src/lib/stripe/utils";
import { FREE_PLAN_CREDITS } from "@/src/lib/subscription/credits";
import { eq } from "drizzle-orm";
import Stripe from "stripe";

function getCreditsFromProduct(product: Stripe.Product) {
  const credits = Number.parseInt(product.metadata.credits_allowed ?? "", 10);
  return Number.isFinite(credits) && credits > 0 ? credits : 100;
}

function getPlanTypeFromProduct(product: Stripe.Product) {
  return product.metadata.plan_type ?? "pro";
}

async function resolveProduct(
  price: Stripe.Price,
): Promise<Stripe.Product | null> {
  const product = price.product;
  if (!product) {
    return null;
  }

  if (typeof product === "string") {
    const stripe = getStripe();
    const retrieved = await stripe.products.retrieve(product);
    if ("deleted" in retrieved) return null;

    return retrieved;
  }
  if ("deleted" in product) {
    return null;
  }

  return product;
}

async function getPriceWithProduct(
  priceOrId: string | Stripe.Price,
): Promise<Stripe.Price> {
  const stripe = getStripe();

  if (typeof priceOrId === "string") {
    return stripe.prices.retrieve(priceOrId, { expand: ["product"] });
  }

  if (typeof priceOrId.product === "string") {
    return stripe.prices.retrieve(priceOrId.id, { expand: ["product"] });
  }

  return priceOrId;
}

export async function syncSubscriptionFromStripe(
  profileId: string,
  stripeSubscription: Stripe.Subscription,
  options?: { resetCreditsUsed?: boolean | "if-changed" },
) {
  const item = stripeSubscription.items.data[0];

  if (!item) {
    throw new Error("Stripe subscription has no price item");
  }

  const price = await getPriceWithProduct(item.price);
  const product = await resolveProduct(price);
  if (!product) {
    throw new Error("Stripe product could not be resolved");
  }

  // A subscription that is cancelled (set to end) no longer gives a paid plan:
  // show the Free plan right away. "Resume subscription" brings the plan back.
  const isScheduledToEnd =
    stripeSubscription.cancel_at_period_end ||
    Boolean(stripeSubscription.cancel_at);
  const planType = isScheduledToEnd ? "free" : getPlanTypeFromProduct(product);
  const creditsAllowed = isScheduledToEnd
    ? FREE_PLAN_CREDITS
    : getCreditsFromProduct(product);

  const stripeCustomerId =
    typeof stripeSubscription.customer === "string"
      ? stripeSubscription.customer
      : stripeSubscription.customer.id;

  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
  });

  const currentPeriodEnd = getSubscriptionPeriodEnd(stripeSubscription);

  // "if-changed": reset used credits only for a new Stripe subscription or a
  // new billing period. Switching plan inside the same period (upgrade or
  // downgrade) keeps the credits already used, and pressing "Refresh plan
  // status" again with nothing changed must NOT hand out free credits.
  const subscriptionChanged =
    !existing ||
    existing.stripeSubscriptionId !== stripeSubscription.id ||
    (existing.currentPeriodEnd?.getTime() ?? null) !==
      (currentPeriodEnd?.getTime() ?? null);

  const shouldResetCredits =
    options?.resetCreditsUsed === true ||
    (options?.resetCreditsUsed === "if-changed" && subscriptionChanged);

  const updateData = {
    planType,
    stripeCustomerId,
    stripeSubscriptionId: stripeSubscription.id,
    status: stripeSubscription.status,
    creditsAllowed,
    currentPeriodEnd,
    ...(shouldResetCredits ? { creditsUsed: 0 } : {}),
  };

  if (existing) {
    const [updated] = await db
      .update(subscriptions)
      .set(updateData)
      .where(eq(subscriptions.profileId, profileId))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(subscriptions)
    .values({
      profileId,
      ...updateData,
      creditsUsed: 0,
    })
    .returning();

  return created;
}

export async function resetToFreePlan(profileId: string) {
  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
  });

  const updateData = {
    planType: "free",
    stripeSubscriptionId: null,
    status: "active",
    creditsAllowed: FREE_PLAN_CREDITS,
    creditsUsed: 0,
    currentPeriodEnd: null,
  };

  if (existing) {
    const [updated] = await db
      .update(subscriptions)
      .set(updateData)
      .where(eq(subscriptions.profileId, profileId))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(subscriptions)
    .values({
      profileId,
      ...updateData,
    })
    .returning();

  return created;
}

async function stripeCustomerExists(customerId: string) {
  try {
    const customer = await getStripe().customers.retrieve(customerId);
    return !("deleted" in customer && customer.deleted);
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.code === "resource_missing"
    ) {
      return false;
    }
    throw error;
  }
}

export async function ensureStripeCustomer(
  profileId: string,
  email?: string | null,
) {
  const stripe = getStripe();
  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
  });

  // The saved customer id can be stale (deleted in Stripe, or created with another
  // Stripe account / test-live mode). Only reuse it if Stripe still knows it.
  if (
    existing?.stripeCustomerId &&
    (await stripeCustomerExists(existing.stripeCustomerId))
  ) {
    return existing.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    email: email ?? undefined,
    metadata: { profileId },
  });

  if (existing) {
    await db
      .update(subscriptions)
      .set({ stripeCustomerId: customer.id })
      .where(eq(subscriptions.profileId, profileId));
  } else {
    await db.insert(subscriptions).values({
      profileId,
      stripeCustomerId: customer.id,
      planType: "free",
      status: "active",
      creditsAllowed: FREE_PLAN_CREDITS,
      creditsUsed: 0,
    });
  }

  return customer.id;
}
