"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BASIC_YEARLY_PRICE_DATA, getStripeClient, PREMIUM_YEARLY_PRICE_DATA, StripeNotConfiguredError } from "@/lib/stripe";
import { startNetopiaPayment, NetopiaNotConfiguredError } from "@/lib/netopia";
import { startPaypalSubscription, PaypalNotConfiguredError } from "@/lib/paypal";
import { getT, type Locale } from "@/lib/i18n";

const SITE_URL = "https://pawfectpair.app";

async function startCheckout(plan: "basic" | "premium") {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  let stripe, testMode;
  try {
    ({ stripe, testMode } = await getStripeClient());
  } catch (e) {
    if (e instanceof StripeNotConfiguredError) {
      redirect("/planuri?eroare=stripe_neconfigurat");
    }
    throw e;
  }
  void testMode;

  const priceData = plan === "premium" ? PREMIUM_YEARLY_PRICE_DATA : BASIC_YEARLY_PRICE_DATA;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: profile?.stripe_customer_id ?? undefined,
    customer_email: profile?.stripe_customer_id ? undefined : (user.email ?? undefined),
    client_reference_id: user.id,
    line_items: [{ price_data: priceData, quantity: 1 }],
    success_url: `${SITE_URL}/planuri?checkout=succes`,
    cancel_url: `${SITE_URL}/planuri?checkout=anulat`,
    metadata: { user_id: user.id, plan },
    // propagat si pe abonamentul rezultat — subscription.updated/deleted nu
    // mai primesc metadata sesiunii de checkout, doar pe a abonamentului.
    subscription_data: { metadata: { user_id: user.id, plan } },
  });

  if (!session.url) {
    const cookieStore = await cookies();
    const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
    const t = getT(locale);
    throw new Error(t.plansApp.errorNoCheckoutUrl);
  }
  redirect(session.url);
}

export async function startBasicCheckout() {
  await startCheckout("basic");
}

export async function startPremiumCheckout() {
  await startCheckout("premium");
}

const PLAN_PRICES_EUR: Record<"basic" | "premium", number> = { basic: 5.99, premium: 19.99 };

function generateReferenceCode() {
  return `PC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

/** Transfer bancar — fără procesator extern, adminul confirmă manual după ce vede banii în cont. */
export async function initiateBankTransfer(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");

  const plan = String(formData.get("plan") ?? "");
  if (plan !== "basic" && plan !== "premium") throw new Error("Plan invalid.");

  // Nu ne bazăm doar pe faptul că butonul e ascuns în UI dacă providerul e
  // dezactivat — un POST direct către acest server action ar putea ocoli asta.
  const admin = createAdminClient();
  const { data: bankProvider } = await admin
    .from("subscription_payment_providers")
    .select("enabled, extra")
    .eq("provider", "bank_transfer")
    .single();
  const bankExtra = (bankProvider?.extra ?? {}) as { iban?: string; account_holder?: string };
  if (!bankProvider?.enabled || !bankExtra.iban || !bankExtra.account_holder) {
    redirect("/planuri?eroare=transfer_neconfigurat");
  }

  const supabase = await createClient();
  const referenceCode = generateReferenceCode();

  const { error } = await supabase.from("pending_bank_transfers").insert({
    user_id: user.id,
    plan,
    reference_code: referenceCode,
    amount_eur: PLAN_PRICES_EUR[plan],
    status: "pending",
  });
  if (error) throw new Error(error.message);

  redirect(`/planuri?transfer=${referenceCode}`);
}

/** Netopia — plată unică prin pagina lor găzduită, reînnoită anual (nu abonament recurent). */
async function startNetopiaCheckout(plan: "basic" | "premium") {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  const [firstName, ...rest] = (profile?.full_name ?? "Client PawfectPair").trim().split(/\s+/);
  const lastName = rest.join(" ") || "PawfectPair";

  let paymentUrl: string;
  try {
    paymentUrl = await startNetopiaPayment({
      plan,
      amountEur: PLAN_PRICES_EUR[plan],
      userId: user.id,
      email: user.email ?? "",
      firstName: firstName || "Client",
      lastName,
    });
  } catch (e) {
    if (e instanceof NetopiaNotConfiguredError) redirect("/planuri?eroare=netopia_neconfigurat");
    throw e;
  }
  redirect(paymentUrl);
}

export async function startNetopiaBasicCheckout() {
  await startNetopiaCheckout("basic");
}

export async function startNetopiaPremiumCheckout() {
  await startNetopiaCheckout("premium");
}

/** PayPal — abonament recurent real prin Subscriptions API. */
async function startPaypalCheckout(plan: "basic" | "premium") {
  const user = await getUser();
  if (!user) redirect("/login");

  let approveUrl: string;
  try {
    approveUrl = await startPaypalSubscription({ plan, userId: user.id });
  } catch (e) {
    if (e instanceof PaypalNotConfiguredError) redirect("/planuri?eroare=paypal_neconfigurat");
    throw e;
  }
  redirect(approveUrl);
}

export async function startPaypalBasicCheckout() {
  await startPaypalCheckout("basic");
}

export async function startPaypalPremiumCheckout() {
  await startPaypalCheckout("premium");
}

/** Portal de gestionare abonament (anulare, schimbare metodă de plată) — Stripe Billing Portal. */
export async function openBillingPortal() {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  if (!profile?.stripe_customer_id) redirect("/planuri");

  const { stripe } = await getStripeClient();
  const portalSession = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${SITE_URL}/planuri`,
  });

  redirect(portalSession.url);
}
