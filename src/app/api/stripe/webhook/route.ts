import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import Stripe from "stripe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Stripe not configured." }, { status: 503 });
  }

  const body = await req.text();
  const sig = req.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    return NextResponse.json({ error: `Webhook error: ${err}` }, { status: 400 });
  }

  // Log meaningful events (extend to write to DB when Supabase is wired)
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as unknown as { metadata?: Record<string, string> };
      console.log(`✅ Checkout complete for user ${session.metadata?.userId}`);
      // TODO: upsert subscription record in Supabase
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      console.log(`🔄 Subscription ${event.type} — status: ${sub.status}`);
      // TODO: update plan in Supabase user profile
      break;
    }
    case "invoice.payment_failed": {
      console.log("❌ Payment failed");
      break;
    }
  }

  return NextResponse.json({ received: true });
}
