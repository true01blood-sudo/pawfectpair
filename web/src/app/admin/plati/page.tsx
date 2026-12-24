import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { updatePaymentProvider, updateBankTransferConfig, updateNetopiaConfig, confirmBankTransfer, rejectBankTransfer } from "./actions";
import { getT, type Locale } from "@/lib/i18n";

export default async function AdminPlatiPage() {
  const { supabase } = await requireAdminModule("plati");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const PROVIDER_LABELS: Record<string, { name: string; hint: string }> = {
    stripe: { name: t.adminOpsApp.plati.providerLabels.stripe.name, hint: t.adminOpsApp.plati.providerLabels.stripe.hint },
    payu: { name: t.adminOpsApp.plati.providerLabels.payu.name, hint: t.adminOpsApp.plati.providerLabels.payu.hint },
    netopia: { name: t.adminOpsApp.plati.providerLabels.netopia.name, hint: t.adminOpsApp.plati.providerLabels.netopia.hint },
    revolut: { name: t.adminOpsApp.plati.providerLabels.revolut.name, hint: t.adminOpsApp.plati.providerLabels.revolut.hint },
    paypal: { name: t.adminOpsApp.plati.providerLabels.paypal.name, hint: t.adminOpsApp.plati.providerLabels.paypal.hint },
  };

  // PayPal nu are "cheie publică"/"cheie secretă" — formularul generic e
  // refolosit ca atare, doar etichetele se schimbă ca adminul să știe ce
  // să lipească în fiecare câmp.
  const GENERIC_FIELD_LABELS: Record<string, { publicKey: string; secretKey: string; webhookSecret: string; publicKeyPlaceholder: string; secretKeyPlaceholder: string }> = {
    paypal: {
      publicKey: "Client ID",
      secretKey: "Client Secret",
      webhookSecret: "Webhook ID",
      publicKeyPlaceholder: "AY1...",
      secretKeyPlaceholder: "EL1...",
    },
  };

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Nu selectăm niciodată secret_key / webhook_secret direct — doar dacă
  // sunt setate (boolean), ca să nu trimitem secretele către client la fiecare randare.
  const [
    { data: providers },
    { count: premiumCount },
    { count: basicCount },
    { count: freeCount },
    { data: expiringSoon },
    { data: recentSubs },
    { data: pendingTransfers },
  ] = await Promise.all([
    supabase
      .from("subscription_payment_providers")
      .select("provider, enabled, test_mode, public_key, extra, updated_at, secret_key, webhook_secret")
      .not("provider", "in", "(bank_transfer,netopia)")
      .order("provider"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("plan", "premium"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("plan", "basic"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("plan", "free"),
    supabase
      .from("profiles")
      .select("id, full_name, plan_expires_at, plan_source")
      .in("plan", ["basic", "premium"])
      .not("plan_expires_at", "is", null)
      .lte("plan_expires_at", in7Days)
      .order("plan_expires_at", { ascending: true })
      .limit(20),
    supabase
      .from("profiles")
      .select("id, full_name, plan_purchased_at")
      .eq("plan_source", "purchased")
      .not("plan_purchased_at", "is", null)
      .order("plan_purchased_at", { ascending: false })
      .limit(10),
    supabase
      .from("pending_bank_transfers")
      .select("id, plan, amount_eur, reference_code, created_at, profiles(full_name)")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
  ]);

  const rows = (providers ?? []).map((p) => ({
    ...p,
    has_secret: !!p.secret_key,
    has_webhook: !!p.webhook_secret,
    secret_key: undefined,
    webhook_secret: undefined,
  }));

  const { data: bankTransferRow } = await supabase
    .from("subscription_payment_providers")
    .select("enabled, extra, updated_at")
    .eq("provider", "bank_transfer")
    .single();
  const bankExtra = (bankTransferRow?.extra ?? {}) as { iban?: string; bank_name?: string; account_holder?: string; swift?: string };

  const { data: netopiaRow } = await supabase
    .from("subscription_payment_providers")
    .select("enabled, test_mode, public_key, secret_key, extra, updated_at")
    .eq("provider", "netopia")
    .single();
  const netopiaExtra = (netopiaRow?.extra ?? {}) as { public_key_cert?: string };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/admin", label: t.adminOpsApp.breadcrumb.admin }, { label: t.adminOpsApp.plati.breadcrumbLabel }]} />
      <h1 className="text-xl font-bold sm:text-2xl">{t.adminOpsApp.plati.title}</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        {t.adminOpsApp.plati.description}
      </p>

      {/* Statistici rapide */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.premiumUsersLabel}</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>💎 {premiumCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.basicUsersLabel}</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>✨ {basicCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.freeUsersLabel}</p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--foreground)" }}>🆓 {freeCount ?? 0}</p>
        </div>
      </div>

      {/* Transferuri bancare în așteptare */}
      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="font-semibold">{t.adminOpsApp.plati.pendingTransfersHeading}</h2>
        {pendingTransfers && pendingTransfers.length > 0 ? (
          <div className="mt-3 flex flex-col divide-y" style={{ borderColor: "var(--card-border)" }}>
            {pendingTransfers.map((pt) => (
              <div key={pt.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <p style={{ color: "var(--foreground)" }}>
                    {(pt.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "—"} — {pt.plan === "premium" ? "PetCare+" : "Basic"}
                  </p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {t.adminOpsApp.plati.referenceLabel} {pt.reference_code} · {t.adminOpsApp.plati.amountLabel} {Number(pt.amount_eur).toFixed(2)}€
                  </p>
                </div>
                <div className="flex gap-2">
                  <form action={confirmBankTransfer}>
                    <input type="hidden" name="id" value={pt.id} />
                    <button type="submit" className="rounded-full px-3 py-1.5 text-xs font-semibold text-white" style={{ background: "var(--success, #16A34A)" }}>
                      {t.adminOpsApp.plati.confirmButton}
                    </button>
                  </form>
                  <form action={rejectBankTransfer}>
                    <input type="hidden" name="id" value={pt.id} />
                    <button type="submit" className="rounded-full border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}>
                      {t.adminOpsApp.plati.rejectButton}
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.emptyPendingTransfers}</p>
        )}
      </section>

      {/* Expiră în curând */}
      <section className="mt-6 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="font-semibold">{t.adminOpsApp.plati.expiringHeading}</h2>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.plati.expiringNote}
        </p>
        {expiringSoon && expiringSoon.length > 0 ? (
          <div className="mt-3 flex flex-col divide-y" style={{ borderColor: "var(--card-border)" }}>
            {expiringSoon.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p style={{ color: "var(--foreground)" }}>{u.full_name ?? u.id}</p>
                  {u.plan_source === "promo_launch" && (
                    <span className="text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.promoLaunchTag}</span>
                  )}
                </div>
                <span style={{ color: "var(--muted)" }}>
                  {u.plan_expires_at && new Date(u.plan_expires_at).toLocaleDateString("ro-RO")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.emptyExpiring}</p>
        )}
      </section>

      {/* Abonamente recente */}
      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="font-semibold">{t.adminOpsApp.plati.recentHeading}</h2>
        {recentSubs && recentSubs.length > 0 ? (
          <div className="mt-3 flex flex-col divide-y" style={{ borderColor: "var(--card-border)" }}>
            {recentSubs.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2 text-sm">
                <p style={{ color: "var(--foreground)" }}>{u.full_name ?? u.id}</p>
                <span style={{ color: "var(--muted)" }}>
                  {u.plan_purchased_at && new Date(u.plan_purchased_at).toLocaleDateString("ro-RO")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.emptyRecent}</p>
        )}
      </section>

      <h2 className="mt-8 font-semibold">{t.adminOpsApp.plati.processorsHeading}</h2>
      <div className="mt-3 flex flex-col gap-4">
        {rows.map((p) => {
          const label = PROVIDER_LABELS[p.provider] ?? { name: p.provider, hint: "" };
          const fieldLabels = GENERIC_FIELD_LABELS[p.provider];
          return (
            <section
              key={p.provider}
              className="rounded-2xl border p-4 sm:p-6"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{label.name}</h2>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{label.hint}</p>
                </div>
                {p.enabled && (
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={{ background: "var(--success-bg, #DCFCE7)", color: "var(--success, #16A34A)" }}
                  >
                    {t.adminOpsApp.plati.activeBadge}{p.test_mode ? t.adminOpsApp.plati.testSuffix : ""}
                  </span>
                )}
              </div>

              <form action={updatePaymentProvider} className="mt-4 flex flex-col gap-3">
                <input type="hidden" name="provider" value={p.provider} />

                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="enabled" defaultChecked={p.enabled} />
                  {t.adminOpsApp.plati.enabledLabel}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="test_mode" defaultChecked={p.test_mode} />
                  {t.adminOpsApp.plati.testModeLabel}
                </label>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{fieldLabels?.publicKey ?? t.adminOpsApp.plati.publicKeyLabel}</label>
                  <input
                    name="public_key"
                    defaultValue={p.public_key ?? ""}
                    placeholder={fieldLabels?.publicKeyPlaceholder ?? "pk_live_..."}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                    {fieldLabels?.secretKey ?? t.adminOpsApp.plati.secretKeyLabel} {p.has_secret && <span style={{ color: "var(--success, #16A34A)" }}>{t.adminOpsApp.plati.secretKeySetHint}</span>}
                  </label>
                  <input
                    name="secret_key"
                    type="password"
                    placeholder={p.has_secret ? "••••••••" : (fieldLabels?.secretKeyPlaceholder ?? t.adminOpsApp.plati.secretKeyPlaceholder)}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                    {fieldLabels?.webhookSecret ?? t.adminOpsApp.plati.webhookSecretLabel} {p.has_webhook && <span style={{ color: "var(--success, #16A34A)" }}>{t.adminOpsApp.plati.webhookSecretSetHint}</span>}
                  </label>
                  <input
                    name="webhook_secret"
                    type="password"
                    placeholder={t.adminOpsApp.plati.webhookSecretPlaceholder}
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  />
                </div>

                <button
                  type="submit"
                  className="self-start rounded-full px-5 py-2 text-sm font-semibold text-white"
                  style={{ background: "var(--primary)" }}
                >
                  {t.adminOpsApp.plati.saveButton}
                </button>
              </form>
            </section>
          );
        })}
      </div>

      {/* Netopia — 3 credențiale (cheie API, semnătură POS, certificat), nu încap în formularul generic */}
      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">{t.adminOpsApp.plati.providerLabels.netopia.name}</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.providerLabels.netopia.hint}</p>
          </div>
          {netopiaRow?.enabled && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: "var(--success-bg, #DCFCE7)", color: "var(--success, #16A34A)" }}
            >
              {t.adminOpsApp.plati.activeBadge}{netopiaRow.test_mode ? t.adminOpsApp.plati.testSuffix : ""}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.netopiaAdminNote}</p>

        <form action={updateNetopiaConfig} className="mt-4 flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="enabled" defaultChecked={netopiaRow?.enabled ?? false} />
            {t.adminOpsApp.plati.enabledLabel}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="test_mode" defaultChecked={netopiaRow?.test_mode ?? true} />
            {t.adminOpsApp.plati.testModeLabel}
          </label>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.netopiaPosSignatureLabel}</label>
            <input
              name="pos_signature"
              defaultValue={netopiaRow?.public_key ?? ""}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
              {t.adminOpsApp.plati.netopiaApiKeyLabel} {netopiaRow?.secret_key && <span style={{ color: "var(--success, #16A34A)" }}>{t.adminOpsApp.plati.secretKeySetHint}</span>}
            </label>
            <input
              name="api_key"
              type="password"
              placeholder={netopiaRow?.secret_key ? "••••••••" : t.adminOpsApp.plati.netopiaApiKeyPlaceholder}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.netopiaPublicCertLabel}</label>
            <textarea
              name="public_key_cert"
              defaultValue={netopiaExtra.public_key_cert ?? ""}
              rows={4}
              placeholder="-----BEGIN CERTIFICATE-----"
              className="w-full rounded-xl border px-3 py-2 text-sm font-mono bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
            <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.netopiaPublicCertHint}</p>
          </div>

          <button
            type="submit"
            className="self-start rounded-full px-5 py-2 text-sm font-semibold text-white"
            style={{ background: "var(--primary)" }}
          >
            {t.adminOpsApp.plati.saveButton}
          </button>
        </form>
      </section>

      {/* Transfer bancar — fără chei API, doar IBAN/bancă/titular pentru codul QR */}
      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t.adminOpsApp.plati.bankTransferHeading}</h2>
          {bankTransferRow?.enabled && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: "var(--success-bg, #DCFCE7)", color: "var(--success, #16A34A)" }}
            >
              {t.adminOpsApp.plati.activeBadge}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.bankTransferAdminNote}</p>

        <form action={updateBankTransferConfig} className="mt-4 flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="enabled" defaultChecked={bankTransferRow?.enabled ?? false} />
            {t.adminOpsApp.plati.enabledLabel}
          </label>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.bankTransferIbanLabel}</label>
            <input
              name="iban"
              defaultValue={bankExtra.iban ?? ""}
              placeholder="RO49 AAAA 1B31 0075 9384 0000"
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.bankTransferBankNameLabel}</label>
            <input
              name="bank_name"
              defaultValue={bankExtra.bank_name ?? ""}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.bankTransferHolderLabel}</label>
            <input
              name="account_holder"
              defaultValue={bankExtra.account_holder ?? ""}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.plati.bankTransferSwiftLabel}</label>
            <input
              name="swift"
              defaultValue={bankExtra.swift ?? ""}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
              style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
            />
          </div>

          <button
            type="submit"
            className="self-start rounded-full px-5 py-2 text-sm font-semibold text-white"
            style={{ background: "var(--primary)" }}
          >
            {t.adminOpsApp.plati.saveButton}
          </button>
        </form>
      </section>

      <p className="mt-6 text-xs" style={{ color: "var(--muted)" }}>
        {t.adminOpsApp.plati.footerNote}
      </p>
    </main>
  );
}
