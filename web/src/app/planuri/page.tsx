import Link from "next/link";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateBankTransferQr } from "@/lib/bank-transfer-qr";
import { getT, type Locale } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import {
  startBasicCheckout,
  startPremiumCheckout,
  initiateBankTransfer,
  startNetopiaBasicCheckout,
  startNetopiaPremiumCheckout,
  startPaypalBasicCheckout,
  startPaypalPremiumCheckout,
  openBillingPortal,
} from "./actions";

const PROMO_CUTOFF = new Date("2026-12-30T23:59:59+02:00");

// Mirror al hasBasicAccess/hasPremiumAccess din packages/shared/src/types/profile.ts
// — web nu are @pawfectpair/shared ca dependență, nu merită adăugată doar
// pentru aceste verificări scurte.
function isPlanActive(profile: { plan_expires_at: string | null }): boolean {
  if (!profile.plan_expires_at) return true;
  return new Date(profile.plan_expires_at).getTime() > Date.now();
}
function hasBasicAccess(profile: { plan: string; plan_expires_at: string | null } | null): boolean {
  if (!profile || (profile.plan !== "basic" && profile.plan !== "premium")) return false;
  return isPlanActive(profile);
}
function hasPremiumAccess(profile: { plan: string; plan_expires_at: string | null } | null): boolean {
  if (!profile || profile.plan !== "premium") return false;
  return isPlanActive(profile);
}

export const metadata = {
  title: "Planuri — Pet Care",
  description: "Planuri gratuite și Premium pentru useri, listări gratuite și Pro pentru furnizori (veterinari, pensiuni, traineri).",
};

export default async function PlanuriPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; eroare?: string; transfer?: string }>;
}) {
  const { checkout, eroare, transfer } = await searchParams;
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const USER_FREE_MODULES: readonly string[] = t.plansApp.freeModules;
  const USER_BASIC_MODULES: readonly string[] = t.plansApp.basicModules;
  const USER_PREMIUM_MODULES: readonly string[] = t.plansApp.premiumModules;
  const supabase = await createClient();
  const user = await getUser();

  let profile: { plan: string; plan_source: string | null; plan_expires_at: string | null } | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("plan, plan_source, plan_expires_at").eq("id", user.id).single();
    profile = data;
  }

  // subscription_payment_providers are RLS admin-only — citim cu clientul
  // de serviciu, la fel ca lib/stripe.ts pentru cheia secretă Stripe. Nu
  // lăsăm toată pagina să cadă dacă service_role/migrația 0091 lipsesc —
  // transferul bancar e un canal opțional, nu critic pentru restul paginii.
  let bankExtra: { iban?: string; bank_name?: string; account_holder?: string; swift?: string } = {};
  let bankTransferEnabled = false;
  let paypalEnabled = false;
  let netopiaEnabled = false;
  try {
    const admin = createAdminClient();
    const { data: providerRows } = await admin
      .from("subscription_payment_providers")
      .select("provider, enabled, public_key, secret_key, extra")
      .in("provider", ["bank_transfer", "paypal", "netopia"]);
    for (const row of providerRows ?? []) {
      if (row.provider === "bank_transfer") {
        bankExtra = (row.extra ?? {}) as typeof bankExtra;
        bankTransferEnabled = !!row.enabled && !!bankExtra.iban && !!bankExtra.account_holder;
      } else if (row.provider === "paypal") {
        paypalEnabled = !!row.enabled && !!row.public_key && !!row.secret_key;
      } else if (row.provider === "netopia") {
        netopiaEnabled = !!row.enabled && !!row.public_key && !!row.secret_key;
      }
    }
  } catch {
    // service_role lipsă sau migrația 0091 nu e încă aplicată — tratăm toate ca dezactivate.
  }

  let bankTransferQr: { qrDataUrl: string; amountEur: number; referenceCode: string } | null = null;
  if (transfer && user && bankTransferEnabled) {
    const { data: pending } = await supabase
      .from("pending_bank_transfers")
      .select("reference_code, amount_eur, status")
      .eq("reference_code", transfer)
      .eq("user_id", user.id)
      .single();
    if (pending && pending.status === "pending") {
      const qrDataUrl = await generateBankTransferQr(
        { iban: bankExtra.iban!, accountHolder: bankExtra.account_holder!, swift: bankExtra.swift },
        pending.amount_eur,
        pending.reference_code
      );
      bankTransferQr = { qrDataUrl, amountEur: pending.amount_eur, referenceCode: pending.reference_code };
    }
  }

  const isPromoActive = new Date() < PROMO_CUTOFF;
  const premium = hasPremiumAccess(profile);
  const basic = hasBasicAccess(profile);

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>{t.plansApp.pageTitle}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.plansApp.pageSubtitle}
          </p>

          {checkout === "succes" && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--success, #16A34A)", background: "var(--success-bg, #DCFCE7)" }}>
              <p className="font-semibold" style={{ color: "var(--success, #16A34A)" }}>{t.plansApp.checkoutSuccessMessage}</p>
            </div>
          )}
          {checkout === "anulat" && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{t.plansApp.checkoutCancelledMessage}</p>
            </div>
          )}
          {eroare === "stripe_neconfigurat" && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--danger, #DC2626)", background: "var(--danger-bg, #FEE2E2)" }}>
              <p className="text-sm" style={{ color: "var(--danger, #DC2626)" }}>{t.plansApp.stripeErrorMessage}</p>
            </div>
          )}
          {eroare === "transfer_neconfigurat" && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--danger, #DC2626)", background: "var(--danger-bg, #FEE2E2)" }}>
              <p className="text-sm" style={{ color: "var(--danger, #DC2626)" }}>{t.plansApp.bankTransferErrorMessage}</p>
            </div>
          )}
          {(eroare === "netopia_neconfigurat" || eroare === "paypal_neconfigurat") && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--danger, #DC2626)", background: "var(--danger-bg, #FEE2E2)" }}>
              <p className="text-sm" style={{ color: "var(--danger, #DC2626)" }}>{t.plansApp.paymentMethodUnavailableMessage}</p>
            </div>
          )}

          {bankTransferQr && (
            <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border p-5 text-center" style={{ borderColor: "var(--primary)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--foreground)" }}>{t.plansApp.bankTransferInstructionsTitle}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bankTransferQr.qrDataUrl} alt="QR" width={220} height={220} className="rounded-xl" />
              <p className="text-xs" style={{ color: "var(--muted)" }}>{t.plansApp.bankTransferScanNotice}</p>
              <p className="text-sm" style={{ color: "var(--foreground)" }}>
                {t.plansApp.bankTransferAmountLabel}: <strong>{bankTransferQr.amountEur.toFixed(2)}€</strong>
              </p>
              <p className="text-sm" style={{ color: "var(--foreground)" }}>
                {t.plansApp.bankTransferReferenceLabel}: <strong>{bankTransferQr.referenceCode}</strong>
              </p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>{t.plansApp.bankTransferConfirmNotice}</p>
            </div>
          )}

          {isPromoActive && (
            <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "var(--primary)", background: "color-mix(in srgb, var(--primary) 8%, var(--card-bg))" }}>
              <p className="font-semibold" style={{ color: "var(--foreground)" }}>{t.plansApp.promoTitle}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                {t.plansApp.promoTextBefore} <strong>{t.plansApp.promoDate1}</strong> {t.plansApp.promoTextMiddle}{" "}
                <strong>{t.plansApp.promoDate2}</strong>. {t.plansApp.promoTextAfter}
              </p>
            </div>
          )}

          {user && profile && (
            <div className="mt-4 rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{t.plansApp.currentPlanLabel}</p>
              <p className="mt-1 text-lg font-bold" style={{ color: "var(--foreground)" }}>
                {premium ? t.plansApp.planPremiumLabel : basic ? t.plansApp.planBasicLabel : t.plansApp.planFreeLabel}
                {(premium || basic) && profile.plan_expires_at && (
                  <span className="ml-2 text-sm font-normal" style={{ color: "var(--muted)" }}>
                    {t.plansApp.activeUntilLabel.replace("{date}", new Date(profile.plan_expires_at).toLocaleDateString("ro-RO"))}
                  </span>
                )}
              </p>
            </div>
          )}

          {/* Planuri useri */}
          <h2 className="mt-8 text-lg font-bold" style={{ color: "var(--foreground)" }}>{t.plansApp.forOwnersHeading}</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border p-5" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--foreground)" }}>{t.plansApp.freePlanName}</p>
              <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>0€</p>
              <ul className="mt-3 space-y-1.5 text-sm" style={{ color: "var(--muted)" }}>
                {USER_FREE_MODULES.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </div>

            <div className="rounded-2xl border p-5" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--foreground)" }}>{t.plansApp.basicPlanName}</p>
              <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>5,99€<span className="text-sm font-normal" style={{ color: "var(--muted)" }}>{t.plansApp.perYearSuffix}</span></p>
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.plansApp.includesFreeText}</p>
              <ul className="mt-3 space-y-1.5 text-sm" style={{ color: "var(--muted)" }}>
                {USER_BASIC_MODULES.map((m) => <li key={m}>{m}</li>)}
              </ul>
              {!user ? (
                <Link
                  href="/login"
                  className="mt-4 block w-full rounded-full px-5 py-2.5 text-center text-sm font-semibold"
                  style={{ background: "var(--primary)", color: "white" }}
                >
                  {t.plansApp.loginToSubscribeCta}
                </Link>
              ) : basic && !premium ? (
                <form action={openBillingPortal}>
                  <button
                    type="submit"
                    className="mt-4 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  >
                    {t.plansApp.manageSubscriptionCta}
                  </button>
                </form>
              ) : !premium ? (
                <>
                  <form action={startBasicCheckout}>
                    <button
                      type="submit"
                      className="mt-4 w-full rounded-full px-5 py-2.5 text-sm font-semibold"
                      style={{ background: "var(--primary)", color: "white" }}
                    >
                      {t.plansApp.subscribeBasicCta}
                    </button>
                  </form>
                  {paypalEnabled && (
                    <form action={startPaypalBasicCheckout}>
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.paypalCta}
                      </button>
                    </form>
                  )}
                  {netopiaEnabled && (
                    <form action={startNetopiaBasicCheckout}>
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.netopiaCta}
                      </button>
                    </form>
                  )}
                  {bankTransferEnabled && (
                    <form action={initiateBankTransfer}>
                      <input type="hidden" name="plan" value="basic" />
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.bankTransferCta}
                      </button>
                    </form>
                  )}
                </>
              ) : null}
            </div>

            <div className="rounded-2xl border-2 p-5" style={{ borderColor: "var(--primary)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--primary)" }}>{t.plansApp.premiumPlanName}</p>
              <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>19,99€<span className="text-sm font-normal" style={{ color: "var(--muted)" }}>{t.plansApp.perYearSuffix}</span></p>
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.plansApp.includesBasicText}</p>
              <ul className="mt-3 space-y-1.5 text-sm" style={{ color: "var(--muted)" }}>
                {USER_PREMIUM_MODULES.map((m) => <li key={m}>{m}</li>)}
                <li>{t.plansApp.priorityBookingText}</li>
              </ul>
              {!user ? (
                <Link
                  href="/login"
                  className="mt-4 block w-full rounded-full px-5 py-2.5 text-center text-sm font-semibold"
                  style={{ background: "var(--primary)", color: "white" }}
                >
                  {t.plansApp.loginToSubscribeCta}
                </Link>
              ) : premium ? (
                <form action={openBillingPortal}>
                  <button
                    type="submit"
                    className="mt-4 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  >
                    {t.plansApp.manageSubscriptionCta}
                  </button>
                </form>
              ) : (
                <>
                  <form action={startPremiumCheckout}>
                    <button
                      type="submit"
                      className="mt-4 w-full rounded-full px-5 py-2.5 text-sm font-semibold"
                      style={{ background: "var(--primary)", color: "white" }}
                    >
                      {t.plansApp.subscribeCta}
                    </button>
                  </form>
                  {paypalEnabled && (
                    <form action={startPaypalPremiumCheckout}>
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.paypalCta}
                      </button>
                    </form>
                  )}
                  {netopiaEnabled && (
                    <form action={startNetopiaPremiumCheckout}>
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.netopiaCta}
                      </button>
                    </form>
                  )}
                  {bankTransferEnabled && (
                    <form action={initiateBankTransfer}>
                      <input type="hidden" name="plan" value="premium" />
                      <button
                        type="submit"
                        className="mt-2 w-full rounded-full border px-5 py-2.5 text-sm font-semibold"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.plansApp.bankTransferCta}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Planuri furnizori */}
          <h2 className="mt-10 text-lg font-bold" style={{ color: "var(--foreground)" }}>{t.plansApp.forProvidersHeading}</h2>
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.plansApp.forProvidersSubtitle}</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border p-5" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--foreground)" }}>{t.plansApp.basicListingName}</p>
              <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>0€</p>
              <ul className="mt-3 space-y-1.5 text-sm" style={{ color: "var(--muted)" }}>
                <li>{t.plansApp.basicFeature1}</li>
                <li>{t.plansApp.basicFeature2}</li>
              </ul>
            </div>
            <div className="rounded-2xl border-2 p-5" style={{ borderColor: "var(--primary)", background: "var(--card-bg)" }}>
              <p className="font-semibold" style={{ color: "var(--primary)" }}>{t.plansApp.proPlanName}</p>
              <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>{t.plansApp.proPriceFrom}<span className="text-sm font-normal" style={{ color: "var(--muted)" }}>{t.plansApp.perMonthSuffix}</span></p>
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.plansApp.proPriceNote}</p>
              <ul className="mt-3 space-y-1.5 text-sm" style={{ color: "var(--muted)" }}>
                <li>{t.plansApp.proFeatureVerifiedBadge}</li>
                <li>{t.plansApp.proFeaturePriority}</li>
                <li>{t.plansApp.proFeatureBookings}</li>
                <li>{t.plansApp.proFeatureStats}</li>
                <li>{t.plansApp.proFeatureReviews}</li>
              </ul>
              <button
                disabled
                className="mt-4 w-full rounded-full px-5 py-2.5 text-sm font-semibold opacity-50"
                style={{ background: "var(--primary)", color: "white" }}
                title={t.plansApp.proComingSoonTitle}
              >
                {t.plansApp.proComingSoonCta}
              </button>
            </div>
          </div>

          <p className="mt-6 text-xs" style={{ color: "var(--muted)" }}>
            {t.plansApp.futureNoticeText}
          </p>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
