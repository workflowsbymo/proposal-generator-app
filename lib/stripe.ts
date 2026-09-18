import Stripe from "stripe";

let client: Stripe | null = null;

export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env to take payments.");
  }
  // Pinning is deliberately left to the SDK's bundled API version.
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/**
 * Stripe expects the smallest currency unit, which is what proposal amounts are
 * already stored in — except for zero-decimal currencies, where our "minor
 * units" are 100x too large.
 */
const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga",
  "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
]);

export function toStripeAmount(minorUnits: number, currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase())
    ? Math.round(minorUnits / 100)
    : minorUnits;
}
