/**
 * Webhook PayPal — actualizează profiles.plan pe baza evenimentelor reale
 * de abonament, la fel ca webhook-ul Stripe.
 *
 * Config necesară în PayPal Developer Dashboard -> Apps -> webhook-ul tău:
 *   URL: https://pawfectpair.app/api/webhooks/paypal
 *   Evenimente: BILLING.SUBSCRIPTION.ACTIVATED, .CANCELLED, .EXPIRED,
 *               .SUSPENDED, PAYMENT.SALE.COMPLETED
 * Webhook ID-ul generat acolo se pune în /admin/plati, la PayPal -> "Secret webhook".
 */
import { verifyPaypalWebhookSignature, getPaypalSubscription, parsePaypalCustomId } from "@/lib/paypal";
import { createAdminClient } from "@/lib/supabase/admin";

type PaypalEvent = {
  event_type: string;
  resource: {
    custom_id?: string;
    billing_agreement_id?: string;
    billing_info?: { next_billing_time?: string };
  };
};

export async function POST(request: Request) {
  const rawBody = await request.text();

  let event: PaypalEvent;
  try {
    event = (await verifyPaypalWebhookSignature(request, rawBody)) as PaypalEvent;
  } catch (err) {
    const message = err instanceof Error ? err.message : "semnătură invalidă";
    return new Response(`Webhook invalid: ${message}`, { status: 400 });
  }

  const admin = createAdminClient();

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED": {
      const parsed = parsePaypalCustomId(event.resource.custom_id);
      if (parsed) {
        await admin
          .from("profiles")
          .update({
            plan: parsed.plan,
            plan_source: "purchased",
            plan_purchased_at: new Date().toISOString(),
            plan_expires_at: event.resource.billing_info?.next_billing_time ?? null,
          })
          .eq("id", parsed.userId);
      }
      break;
    }

    case "BILLING.SUBSCRIPTION.CANCELLED":
    case "BILLING.SUBSCRIPTION.EXPIRED":
    case "BILLING.SUBSCRIPTION.SUSPENDED": {
      const parsed = parsePaypalCustomId(event.resource.custom_id);
      if (parsed) {
        await admin.from("profiles").update({ plan: "free", plan_source: null, plan_expires_at: null }).eq("id", parsed.userId);
      }
      break;
    }

    // Reînnoire anuală — evenimentul nu poartă custom_id, doar id-ul abonamentului.
    case "PAYMENT.SALE.COMPLETED": {
      const subscriptionId = event.resource.billing_agreement_id;
      if (subscriptionId) {
        const subscription = await getPaypalSubscription(subscriptionId);
        const parsed = parsePaypalCustomId(subscription.custom_id);
        if (parsed && subscription.status === "ACTIVE") {
          await admin
            .from("profiles")
            .update({
              plan: parsed.plan,
              plan_source: "purchased",
              plan_expires_at: subscription.billing_info?.next_billing_time ?? null,
            })
            .eq("id", parsed.userId);
        }
      }
      break;
    }

    default:
      break;
  }

  return Response.json({ received: true });
}
