/**
 * Integrare PayPal Subscriptions API v1 — abonament recurent real (spre
 * deosebire de Netopia/transfer bancar, care sunt plăți unice reînnoite
 * manual/anual). Credențiale citite dinamic din subscription_payment_providers
 * (ca la Stripe), nu din variabile de mediu.
 *
 * client_id -> public_key, client_secret -> secret_key, webhook_id (din
 * PayPal Developer Dashboard -> Webhooks) -> webhook_secret — coloane deja
 * existente, refolosite, nu e nevoie de migrare nouă.
 *
 * Planul PayPal (Product + Billing Plan) e creat automat la prima cerere de
 * checkout și cache-uit în extra.planIdBasic / extra.planIdPremium, ca
 * adminul să nu trebuiască să-l creeze manual din dashboard.
 */
import { createAdminClient } from "./supabase/admin";

export class PaypalNotConfiguredError extends Error {
  constructor() {
    super("PayPal nu e activat sau nu are Client ID / Client Secret setate în /admin/plati.");
    this.name = "PaypalNotConfiguredError";
  }
}

const SITE_URL = "https://pawfectpair.app";

export const PLAN_PRICES_EUR: Record<"basic" | "premium", number> = { basic: 5.99, premium: 19.99 };
const PLAN_NAMES: Record<"basic" | "premium", string> = { basic: "Pet Care Basic", premium: "Pet Care+" };

type PaypalConfig = {
  clientId: string;
  clientSecret: string;
  webhookId: string | null;
  sandbox: boolean;
  extra: { planIdBasic?: string; planIdPremium?: string };
};

async function getPaypalConfig(): Promise<PaypalConfig> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("subscription_payment_providers")
    .select("enabled, test_mode, public_key, secret_key, webhook_secret, extra")
    .eq("provider", "paypal")
    .single();

  if (error || !data || !data.enabled || !data.public_key || !data.secret_key) {
    throw new PaypalNotConfiguredError();
  }
  return {
    clientId: data.public_key,
    clientSecret: data.secret_key,
    webhookId: data.webhook_secret,
    sandbox: data.test_mode,
    extra: (data.extra ?? {}) as PaypalConfig["extra"],
  };
}

function apiBase(sandbox: boolean) {
  return sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
}

async function getAccessToken(config: Pick<PaypalConfig, "clientId" | "clientSecret" | "sandbox">): Promise<string> {
  const res = await fetch(`${apiBase(config.sandbox)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`PayPal OAuth a eșuat (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

async function paypalFetch<T>(sandbox: boolean, token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBase(sandbox)}${path}`, {
    ...init,
    headers: { ...init?.headers, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`PayPal ${path} a eșuat (${res.status}): ${await res.text()}`);
  return res.status === 204 ? (null as T) : ((await res.json()) as T);
}

async function ensurePlanId(config: PaypalConfig, token: string, plan: "basic" | "premium"): Promise<string> {
  const cached = plan === "premium" ? config.extra.planIdPremium : config.extra.planIdBasic;
  if (cached) return cached;

  const product = await paypalFetch<{ id: string }>(config.sandbox, token, "/v1/catalog/products", {
    method: "POST",
    body: JSON.stringify({ name: PLAN_NAMES[plan], type: "SERVICE", category: "SOFTWARE" }),
  });

  const billingPlan = await paypalFetch<{ id: string }>(config.sandbox, token, "/v1/billing/plans", {
    method: "POST",
    body: JSON.stringify({
      product_id: product.id,
      name: `${PLAN_NAMES[plan]} — anual`,
      billing_cycles: [
        {
          frequency: { interval_unit: "YEAR", interval_count: 1 },
          tenure_type: "REGULAR",
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: { fixed_price: { value: PLAN_PRICES_EUR[plan].toFixed(2), currency_code: "EUR" } },
        },
      ],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 },
    }),
  });

  const admin = createAdminClient();
  const extraPatch = plan === "premium" ? { planIdPremium: billingPlan.id } : { planIdBasic: billingPlan.id };
  await admin
    .from("subscription_payment_providers")
    .update({ extra: { ...config.extra, ...extraPatch } })
    .eq("provider", "paypal");

  return billingPlan.id;
}

export async function startPaypalSubscription(params: { plan: "basic" | "premium"; userId: string }): Promise<string> {
  const config = await getPaypalConfig();
  const token = await getAccessToken(config);
  const planId = await ensurePlanId(config, token, params.plan);

  const subscription = await paypalFetch<{ links: { rel: string; href: string }[] }>(
    config.sandbox,
    token,
    "/v1/billing/subscriptions",
    {
      method: "POST",
      body: JSON.stringify({
        plan_id: planId,
        custom_id: `${params.userId}:${params.plan}`,
        application_context: {
          brand_name: "Pet Care Services",
          return_url: `${SITE_URL}/planuri?checkout=succes`,
          cancel_url: `${SITE_URL}/planuri?checkout=anulat`,
          user_action: "SUBSCRIBE_NOW",
        },
      }),
    }
  );

  const approve = subscription.links.find((l) => l.rel === "approve");
  if (!approve) throw new Error("PayPal nu a returnat un link de aprobare.");
  return approve.href;
}

/** Verifică semnătura webhook-ului PayPal (header-ele paypal-*) — aruncă dacă nu e de încredere. */
export async function verifyPaypalWebhookSignature(request: Request, rawBody: string): Promise<Record<string, unknown>> {
  const config = await getPaypalConfig();
  if (!config.webhookId) throw new Error("Lipsește Webhook ID PayPal din /admin/plati.");
  const token = await getAccessToken(config);

  const webhookEvent = JSON.parse(rawBody);
  const verification = await paypalFetch<{ verification_status: string }>(
    config.sandbox,
    token,
    "/v1/notifications/verify-webhook-signature",
    {
      method: "POST",
      body: JSON.stringify({
        transmission_id: request.headers.get("paypal-transmission-id"),
        transmission_time: request.headers.get("paypal-transmission-time"),
        cert_url: request.headers.get("paypal-cert-url"),
        auth_algo: request.headers.get("paypal-auth-algo"),
        transmission_sig: request.headers.get("paypal-transmission-sig"),
        webhook_id: config.webhookId,
        webhook_event: webhookEvent,
      }),
    }
  );

  if (verification.verification_status !== "SUCCESS") {
    throw new Error("Semnătura webhook-ului PayPal e invalidă.");
  }
  return webhookEvent;
}

/** Folosit la PAYMENT.SALE.COMPLETED (reînnoire) — evenimentul nu poartă custom_id, doar id-ul abonamentului. */
export async function getPaypalSubscription(subscriptionId: string): Promise<{
  custom_id?: string;
  status: string;
  billing_info?: { next_billing_time?: string };
}> {
  const config = await getPaypalConfig();
  const token = await getAccessToken(config);
  return paypalFetch(config.sandbox, token, `/v1/billing/subscriptions/${subscriptionId}`);
}

export function parsePaypalCustomId(customId: string | undefined): { userId: string; plan: "basic" | "premium" } | null {
  if (!customId) return null;
  const [userId, plan] = customId.split(":");
  if (!userId || (plan !== "basic" && plan !== "premium")) return null;
  return { userId, plan };
}
