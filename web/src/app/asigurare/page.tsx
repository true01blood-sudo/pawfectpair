import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";
import BottomNav from "@/components/BottomNav";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Asigurare animale — PetCare",
  description: "Gestionează polițele de asigurare ale animalelor tale și dosarele de daune.",
};

const POLICY_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  accident: { bg: "color-mix(in srgb, #f59e0b 12%, transparent)", text: "#d97706" },
  illness: { bg: "color-mix(in srgb, #3b82f6 12%, transparent)", text: "#2563eb" },
  comprehensive: { bg: "color-mix(in srgb, var(--primary) 12%, transparent)", text: "var(--primary)" },
  liability: { bg: "color-mix(in srgb, #6b7280 12%, transparent)", text: "#6b7280" },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  active: { bg: "color-mix(in srgb, #16a34a 12%, transparent)", text: "#16a34a" },
  expired: { bg: "color-mix(in srgb, #6b7280 12%, transparent)", text: "#6b7280" },
  cancelled: { bg: "color-mix(in srgb, #ef4444 12%, transparent)", text: "#ef4444" },
};

const CLAIM_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  submitted: { bg: "color-mix(in srgb, #f59e0b 12%, transparent)", text: "#d97706" },
  approved: { bg: "color-mix(in srgb, #16a34a 12%, transparent)", text: "#16a34a" },
  rejected: { bg: "color-mix(in srgb, #ef4444 12%, transparent)", text: "#ef4444" },
  paid: { bg: "color-mix(in srgb, var(--primary) 12%, transparent)", text: "var(--primary)" },
};

export default async function AsigurarePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const POLICY_TYPE_LABELS: Record<string, string> = t.insuranceApp.policyTypes;
  const CLAIM_STATUS_LABELS: Record<string, string> = t.insuranceApp.claimStatuses;

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: policies } = await supabase
    .from("insurance_policies")
    .select("*, pets(name, species)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const { data: claims } = await supabase
    .from("insurance_claims")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const activePolicies = (policies ?? []).filter((p) => p.status === "active");

  const { data: insurancePartners } = await supabase
    .from("external_partners")
    .select("id, name, description, logo_emoji, cta_label, url")
    .eq("category", "asigurare")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  return (
    <>
    <AppShell>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
              {t.insuranceApp.pageTitle}
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
              {t.insuranceApp.pageSubtitle}
            </p>
          </div>
          <Link
            href="/asigurare/adauga"
            className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition-colors"
          >
            {t.insuranceApp.addPolicyCta}
          </Link>
        </div>

        {/* Summary stats */}
        {activePolicies.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div
              className="rounded-2xl border p-3 text-center"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div className="text-xl font-bold" style={{ color: "var(--primary)" }}>{activePolicies.length}</div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>{t.insuranceApp.statActivePolicies}</div>
            </div>
            <div
              className="rounded-2xl border p-3 text-center"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div className="text-xl font-bold" style={{ color: "var(--primary)" }}>
                {(claims ?? []).filter((c) => c.status === "paid").length}
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>{t.insuranceApp.statPaidClaims}</div>
            </div>
            <div
              className="rounded-2xl border p-3 text-center"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div className="text-xl font-bold" style={{ color: "var(--primary)" }}>
                {(activePolicies.reduce((s, p) => s + (p.premium_cents ?? 0), 0) / 100).toFixed(0)} RON
              </div>
              <div className="text-[11px]" style={{ color: "var(--muted)" }}>{t.insuranceApp.statTotalPremiums}</div>
            </div>
          </div>
        )}

        {/* Policies */}
        <section className="mb-8">
          <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
            {t.insuranceApp.myPoliciesHeading}
          </h2>

          {policies && policies.length > 0 ? (
            <div className="space-y-3">
              {policies.map((policy) => {
                const pet = policy.pets as unknown as { name: string; species: string } | null;
                const typeColor = POLICY_TYPE_COLORS[policy.policy_type] ?? POLICY_TYPE_COLORS.comprehensive;
                const statusColor = STATUS_COLORS[policy.status] ?? STATUS_COLORS.active;
                const expiresAt = policy.end_date ? new Date(policy.end_date) : null;
                const daysLeft = expiresAt
                  ? Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                  : null;

                return (
                  <div
                    key={policy.id}
                    className="rounded-2xl border p-4"
                    style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm" style={{ color: "var(--foreground)" }}>
                            {policy.provider}
                          </p>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ background: typeColor.bg, color: typeColor.text }}
                          >
                            {POLICY_TYPE_LABELS[policy.policy_type] ?? policy.policy_type}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ background: statusColor.bg, color: statusColor.text }}
                          >
                            {policy.status === "active" ? t.insuranceApp.statusActive : policy.status === "expired" ? t.insuranceApp.statusExpired : t.insuranceApp.statusCancelled}
                          </span>
                        </div>
                        {pet && (
                          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                            🐾 {pet.name}
                          </p>
                        )}
                        {policy.notes && (
                          <p className="text-xs mt-0.5 line-clamp-1" style={{ color: "var(--muted)" }}>
                            {policy.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-sm" style={{ color: "var(--primary)" }}>
                          {((policy.premium_cents ?? 0) / 100).toFixed(0)} RON/an
                        </p>
                        {daysLeft !== null && daysLeft > 0 && daysLeft < 60 && (
                          <p className="text-[10px] mt-0.5" style={{ color: "#f59e0b" }}>
                            {t.insuranceApp.expiresInDays.replace("{days}", String(daysLeft))}
                          </p>
                        )}
                        {expiresAt && (
                          <p className="text-[10px]" style={{ color: "var(--muted)" }}>
                            {t.insuranceApp.untilLabel} {expiresAt.toLocaleDateString("ro-RO")}
                          </p>
                        )}
                      </div>
                    </div>

                    {policy.policy_number && (
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        {t.insuranceApp.policyNumberPrefix} {policy.policy_number}
                      </p>
                    )}

                    <div className="mt-3 flex gap-2">
                      <Link
                        href={`/asigurare/${policy.id}`}
                        className="flex-1 flex items-center justify-center rounded-xl border py-2 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                        style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}
                      >
                        {t.insuranceApp.detailsLink}
                      </Link>
                      <Link
                        href={`/asigurare/dauna/${policy.id}`}
                        className="flex-1 flex items-center justify-center rounded-xl border py-2 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                        style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}
                      >
                        {t.insuranceApp.claimLink}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className="rounded-2xl border-2 border-dashed p-8 text-center"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <div className="text-4xl mb-3">🛡️</div>
              <p className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
                {t.insuranceApp.emptyTitle}
              </p>
              <p className="text-xs mt-1 mb-4" style={{ color: "var(--muted)" }}>
                {t.insuranceApp.emptySubtitle}
              </p>
              <Link
                href="/asigurare/adauga"
                className="inline-flex rounded-full bg-primary px-5 py-2 text-xs font-bold text-white"
              >
                {t.insuranceApp.addPolicyCta}
              </Link>
            </div>
          )}
        </section>

        {/* Recent claims */}
        {claims && claims.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
              {t.insuranceApp.recentClaimsHeading}
            </h2>
            <div className="space-y-2">
              {claims.map((claim) => {
                const claimStatusColor = CLAIM_STATUS_COLORS[claim.status] ?? CLAIM_STATUS_COLORS.submitted;
                return (
                  <div
                    key={claim.id}
                    className="flex items-center gap-3 rounded-xl border p-3"
                    style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "var(--foreground)" }}>
                        {claim.description}
                      </p>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        {((claim.amount_cents ?? 0) / 100).toFixed(2)} RON ·{" "}
                        {claim.claim_date
                          ? new Date(claim.claim_date).toLocaleDateString("ro-RO")
                          : new Date(claim.created_at).toLocaleDateString("ro-RO")}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0"
                      style={{ background: claimStatusColor.bg, color: claimStatusColor.text }}
                    >
                      {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Insurance partners (affiliate/recomandare) */}
        {insurancePartners && insurancePartners.length > 0 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
              {t.insuranceApp.partnersHeading}
            </h2>
            <div className="flex flex-col gap-2">
              {insurancePartners.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm transition-colors hover:border-primary/40"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-bold" style={{ color: "var(--foreground)" }}>{p.logo_emoji} {p.name}</p>
                    {p.description && (
                      <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{p.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">
                    {p.cta_label}
                  </span>
                </a>
              ))}
            </div>
            <p className="mt-3 text-[10px]" style={{ color: "var(--muted)" }}>
              {t.insuranceApp.partnersFootnote}
            </p>
          </section>
        )}
      </main>
    </AppShell>
    <BottomNav />
    </>
  );
}
