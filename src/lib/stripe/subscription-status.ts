import type Stripe from "stripe";

export type SubscriptionAction = "sync" | "free" | "ignore";

/**
 * What the app should do for a Stripe subscription status.
 * - sync:   the customer has (or still has, e.g. while a payment is retried) a paid plan
 * - free:   the subscription has ended, move the user back to the free plan
 * - ignore: nothing usable yet (e.g. checkout not completed), change nothing
 */
export function getSubscriptionAction(
  status: Stripe.Subscription.Status,
): SubscriptionAction {
  switch (status) {
    case "active":
    case "trialing":
    case "past_due":
      return "sync";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "free";
    default:
      return "ignore";
  }
}
