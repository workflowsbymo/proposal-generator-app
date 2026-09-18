import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  applyCheckoutSession,
  markPaymentIntentFailed,
  markSessionUnpaid,
} from "@/lib/payment-reconcile";
import { stripe, stripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeConfigured() || !secret) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  // The signature is over the exact bytes Stripe sent, so the body must be read
  // raw — parsing it as JSON first would break verification.
  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    return NextResponse.json(
      { error: "invalid_signature", detail: message },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await applyCheckoutSession(event.data.object);
      break;

    case "checkout.session.expired":
      await markSessionUnpaid(event.data.object, "PENDING");
      break;

    case "checkout.session.async_payment_failed":
      await markSessionUnpaid(event.data.object, "FAILED");
      break;

    case "payment_intent.payment_failed":
      await markPaymentIntentFailed(event.data.object);
      break;

    default:
      // Everything else is acknowledged so Stripe stops retrying it.
      break;
  }

  return NextResponse.json({ received: true });
}
