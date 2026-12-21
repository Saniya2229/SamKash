import { getStripe } from "@/src/lib/stripe/client";
import { handleStripeEvent } from "@/src/lib/stripe/webhook-handlers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json(
      { error: "Webhook is not configured" },
      { status: 500 },
    );
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  // The raw body is required for signature verification: do not parse it as JSON first.
  const payload = await request.text();

  let event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(event);
    console.log(`[stripe webhook] ${event.type} (${event.id}): ${result}`);
    return NextResponse.json({ received: true });
  } catch (error) {
    // 500 makes Stripe retry the event later.
    console.error(`[stripe webhook] ${event.type} (${event.id}) failed`, error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
