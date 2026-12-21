import { headers } from "next/headers";
import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }

  return stripeClient;
}

export async function getAppOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) {
    const normalized = /^https?:\/\//i.test(envUrl)
      ? envUrl
      : `https://${envUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  const requestHeaders = await headers();
  const originHeader = requestHeaders.get("origin");
  if (originHeader) {
    return originHeader.replace(/\/+$/, "");
  }

  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (host) {
    const proto =
      requestHeaders.get("x-forwarded-proto") ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${proto}://${host}`;
  }

  return "http://localhost:3000";
}
