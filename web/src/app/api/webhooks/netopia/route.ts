/**
 * Notificare (IPN) NETOPIA — aceeași idee ca webhook-ul Stripe, dar fără
 * sesiune de user, deci scriem direct cu clientul admin (service_role).
 *
 * Config necesară în NETOPIA Payments admin -> Point of sale -> Technical
 * settings: URL notificare = https://pawfectpair.app/api/webhooks/netopia.
 * Cheia API, semnătura POS și certificatul public se pun în /admin/plati.
 */
import { verifyNetopiaNotification, parseNetopiaOrderId, resolvePaymentAction } from "@/lib/netopia";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const token = request.headers.get("verification-token");
  if (!token) {
    return Response.json({ errorCode: 1 }, { status: 400 });
  }

  let notification;
  try {
    notification = await verifyNetopiaNotification(token, rawBody);
  } catch {
    return Response.json({ errorCode: 1 }, { status: 400 });
  }

  const { order, payment } = notification;
  const parsed = parseNetopiaOrderId(order.orderID);
  if (!parsed) {
    // Nu e un orderID construit de noi — ignorăm fără eroare.
    return Response.json({ errorCode: 0 });
  }

  const action = resolvePaymentAction(payment.status);
  if (action === "approve") {
    const admin = createAdminClient();
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    await admin
      .from("profiles")
      .update({
        plan: parsed.plan,
        plan_source: "purchased",
        plan_purchased_at: now.toISOString(),
        plan_expires_at: expiresAt.toISOString(),
      })
      .eq("id", parsed.userId);
  }
  // reject/chargeback/expire/pending/unreadable: nimic de făcut, planul rămâne neschimbat.

  return Response.json({ errorCode: 0 });
}
