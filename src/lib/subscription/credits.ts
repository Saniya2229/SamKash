import { db } from "@/src/lib/db";
import { profiles, subscriptions } from "@/src/lib/db/schema";
import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export const FREE_PLAN_CREDITS = 10;

export class CreditsExhaustedError extends Error {
  constructor() {
    super("Credits exhausted");
    this.name = "CreditsExhaustedError";
  }
}

export async function getOrCreateSubscription(profileId: string) {
  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
    orderBy: [asc(subscriptions.id)],
  });
  if (existing) {
    return existing;
  }

  // The subscription row needs a profile row (foreign key). Normally it already
  // exists; this only matters for a brand-new user and never overwrites anything.
  await db.insert(profiles).values({ id: profileId }).onConflictDoNothing();

  const [created] = await db
    .insert(subscriptions)
    .values({
      profileId,
      planType: "free",
      status: "active",
      creditsAllowed: FREE_PLAN_CREDITS,
      creditsUsed: 0,
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    return created;
  }

  const subscription = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.profileId, profileId),
    orderBy: [asc(subscriptions.id)],
  });

  if (!subscription) {
    throw new Error("Subscription not found");
  }

  return subscription;
}

export async function canSendMessage(profileId: string) {
  const subscription = await getOrCreateSubscription(profileId);
  return subscription.creditsUsed < subscription.creditsAllowed;
}

export async function consumeMessageCredit(profileId: string) {
  await getOrCreateSubscription(profileId);

  const [updated] = await db
    .update(subscriptions)
    .set({
      creditsUsed: sql`${subscriptions.creditsUsed} + 1`,
    })
    .where(
      and(
        eq(subscriptions.profileId, profileId),
        sql`${subscriptions.creditsUsed} < ${subscriptions.creditsAllowed}`,
      ),
    )
    .returning();

  if (!updated) {
    throw new CreditsExhaustedError();
  }

  revalidatePath("/dashboard", "layout");

  return updated;
}

/**
 * Gives one message credit back (never below 0). Used when a chat run fails
 * before the AI produced anything, so the user is not charged for it.
 * `revalidate: false` is for calls made while a response is already streaming.
 */
export async function refundMessageCredit(
  profileId: string,
  options?: { revalidate?: boolean },
) {
  await db
    .update(subscriptions)
    .set({
      creditsUsed: sql`GREATEST(${subscriptions.creditsUsed} - 1, 0)`,
    })
    .where(eq(subscriptions.profileId, profileId));

  if (options?.revalidate !== false) {
    revalidatePath("/dashboard", "layout");
  }
}
