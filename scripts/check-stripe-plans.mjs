// Run:  node --env-file=.env scripts/check-stripe-plans.mjs
// Read-only. Lists every Stripe price and says whether SamKash billing page will show it (and why not).
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("STRIPE_SECRET_KEY not found. Run: node --env-file=.env scripts/check-stripe-plans.mjs");
  process.exit(1);
}

// STRIPE_API_HOST/PORT are only for local testing against a mock server.
const config = process.env.STRIPE_API_HOST
  ? { host: process.env.STRIPE_API_HOST, port: process.env.STRIPE_API_PORT, protocol: "http" }
  : {};
const stripe = new Stripe(key, config);

const KNOWN_PLAN_TYPES = ["pro", "pro_plus", "enterprise"];
const mode = key.startsWith("sk_live") ? "LIVE" : key.startsWith("sk_test") ? "TEST" : "UNKNOWN";
console.log(`Stripe key mode: ${mode}\n`);

const prices = await stripe.prices.list({ limit: 100, expand: ["data.product"] });
if (prices.data.length === 0) {
  console.log("No prices found in this Stripe account/mode. Check that the key matches where you created the plans.");
}

let shown = 0;
const shownTypes = new Map();
for (const price of prices.data) {
  const product = price.product;
  const label = `${price.id}  ${typeof product === "object" && !product.deleted ? product.name : "(product?)"}`;
  const reasons = [];
  const notes = [];

  if (!price.active) reasons.push("price is archived (active=false)");
  if (price.type !== "recurring") reasons.push("price is one-time, not recurring");
  if (!product || typeof product === "string" || product.deleted) {
    reasons.push("product missing/deleted");
  } else {
    if (!product.active) reasons.push("product is archived (active=false)");
    const planType = product.metadata.plan_type;
    const credits = product.metadata.credits_allowed;
    if (!planType) notes.push('metadata "plan_type" missing -> treated as "pro"');
    else if (!KNOWN_PLAN_TYPES.includes(planType))
      notes.push(`plan_type "${planType}" is not one of ${KNOWN_PLAN_TYPES.join("/")} -> label/upgrade order may be wrong`);
    if (!(Number.parseInt(credits ?? "", 10) > 0)) notes.push(`metadata "credits_allowed" missing/0 (got "${credits ?? ""}") -> app uses 100`);
  }

  if (reasons.length === 0) {
    shown++;
    const type = product.metadata.plan_type ?? "pro";
    shownTypes.set(type, [...(shownTypes.get(type) ?? []), label]);
  }
  console.log(reasons.length === 0 ? "SHOWN   " : "HIDDEN  ", label);
  for (const r of reasons) console.log("          reason:", r);
  for (const n of notes) console.log("          note:  ", n);
}
for (const [type, items] of shownTypes) {
  if (items.length > 1) {
    console.log(`\nPROBLEM: plan_type "${type}" is used by ${items.length} plans:`);
    items.forEach((i) => console.log("   -", i));
    console.log('Every plan needs its OWN plan_type (e.g. "pro", "pro_plus"), otherwise all of them show as "Current"/"Active".');
  }
}
console.log(`\n${shown} plan(s) will be shown on the billing page.`);
console.log("Note: the app caches plans for 60s; in dev also delete the .next folder if you changed Stripe just now.");
