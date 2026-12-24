/**
 * Integrare NETOPIA Payments (fost mobilPay), card găzduit de NETOPIA —
 * userul e redirecționat pe pagina lor de plată, nu colectăm date de card.
 * Credențiale citite dinamic din subscription_payment_providers (ca la
 * Stripe), nu din variabile de mediu, ca adminul să poată configura fără
 * redeploy.
 *
 * Plata e un singur transfer anual (ca la transferul bancar), nu un abonament
 * recurent — pachetul "netopia-card" nu expune reîncărcare automată prin
 * token, doar fluxul de plată unică + rambursare. Reînnoirea se face anual,
 * prin aceeași pagină de checkout.
 *
 * ATENȚIE: API-ul oficial NETOPIA v2 nu a putut fi verificat direct (specul
 * OpenAPI e la o adresă blocată geografic pentru fetch automat) — formele
 * de mai jos sunt luate din tipurile TypeScript și din README-ul pachetului
 * "netopia-card" (întreținut activ, testat și pe sandbox-ul real NETOPIA).
 * Testează din sandbox imediat ce există cont, înainte de a trece pe live.
 */
import { Netopia, ErrorCode, resolvePaymentAction, verifyNotification, type NotifyRequest } from "netopia-card";
import { createAdminClient } from "./supabase/admin";

export class NetopiaNotConfiguredError extends Error {
  constructor() {
    super("Netopia nu e activat sau nu are Cheie API / Semnătură POS setate în /admin/plati.");
    this.name = "NetopiaNotConfiguredError";
  }
}

const SITE_URL = "https://pawfectpair.app";

export const PLAN_NAMES: Record<"basic" | "premium", string> = {
  basic: "Pet Care Basic",
  premium: "Pet Care+",
};

async function getNetopiaConfig() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("subscription_payment_providers")
    .select("enabled, test_mode, public_key, secret_key, extra")
    .eq("provider", "netopia")
    .single();

  const extra = (data?.extra ?? {}) as { public_key_cert?: string };
  if (error || !data || !data.enabled || !data.secret_key || !data.public_key) {
    throw new NetopiaNotConfiguredError();
  }
  return {
    apiKey: data.secret_key,
    posSignature: data.public_key,
    publicKeyCert: extra.public_key_cert ?? null,
    sandbox: data.test_mode,
  };
}

/** Codifică user_id + plan direct în orderID, ca la metadata Stripe — nu mai e nevoie de un tabel separat. */
function buildOrderId(userId: string, plan: "basic" | "premium") {
  const planChar = plan === "premium" ? "P" : "B";
  return `PC${planChar}-${userId}-${Date.now().toString(36)}`;
}

const ORDER_ID_RE = /^PC([PB])-([0-9a-fA-F-]{36})-/;

export function parseNetopiaOrderId(orderID: string): { userId: string; plan: "basic" | "premium" } | null {
  const match = ORDER_ID_RE.exec(orderID);
  if (!match) return null;
  return { userId: match[2], plan: match[1] === "P" ? "premium" : "basic" };
}

export async function startNetopiaPayment(params: {
  plan: "basic" | "premium";
  amountEur: number;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
}): Promise<string> {
  const config = await getNetopiaConfig();

  const netopia = new Netopia({
    apiKey: config.apiKey,
    posSignature: config.posSignature,
    sandbox: config.sandbox,
    notifyUrl: `${SITE_URL}/api/webhooks/netopia`,
    redirectUrl: `${SITE_URL}/planuri?checkout=succes`,
    cancelUrl: `${SITE_URL}/planuri?checkout=anulat`,
  });

  netopia.setOrderData({
    amount: params.amountEur,
    billing: {
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
    },
    description: `Abonament ${PLAN_NAMES[params.plan]} (1 an)`,
    orderID: buildOrderId(params.userId, params.plan),
  });
  netopia.setProductsData([
    {
      name: PLAN_NAMES[params.plan],
      code: params.plan,
      category: "subscription",
      price: params.amountEur,
      vat: 0,
    },
  ]);

  const response = await netopia.startPayment();
  if (response.error?.code !== ErrorCode.REDIRECT_TO_PAYMENT_URL || !response.payment?.paymentURL) {
    throw new Error(response.error?.message ?? "Netopia nu a returnat un URL de plată.");
  }
  return response.payment.paymentURL as string;
}

/** Verifică semnătura JWT din header-ul Verification-token — aruncă dacă notificarea nu e de încredere. */
export async function verifyNetopiaNotification(token: string, rawBody: string): Promise<NotifyRequest> {
  const config = await getNetopiaConfig();
  if (!config.publicKeyCert) {
    throw new Error("Lipsește certificatul public NETOPIA (pentru verificarea notificărilor) din /admin/plati.");
  }
  return verifyNotification({
    token,
    rawBody,
    posSignature: config.posSignature,
    publicKey: config.publicKeyCert,
  });
}

export { resolvePaymentAction };
