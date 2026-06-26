import Stripe from "stripe";

// Lazy singleton — only initialised when env var is present
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured.");
  _stripe = new Stripe(key, { apiVersion: "2026-05-27.dahlia" });
  return _stripe;
}

export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    exports: 3,
    resolution: "720p",
    watermark: true,
    ai: false,
  },
  pro: {
    name: "Pro",
    price: 9.99,
    exports: Infinity,
    resolution: "4K",
    watermark: false,
    ai: true,
    priceId: process.env.STRIPE_PRO_PRICE_ID ?? "",
  },
} as const;

export type PlanId = keyof typeof PLANS;
