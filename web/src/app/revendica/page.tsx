import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import { getT, type Locale } from "@/lib/i18n";

export default async function RevendicaPage({
  searchParams,
}: {
  searchParams: Promise<{ tip?: string; q?: string; trimis?: string }>;
}) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const TYPE_LABELS: Record<string, { label: string; emoji: string }> = {
    vet: { label: t.claimApp.typeVetLabel, emoji: "🏥" },
    business: { label: t.claimApp.typeBusinessLabel, emoji: "🏷️" },
  };

  const STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
    pending: { label: t.claimApp.statusPending, bg: "#fef9c3", color: "#ca8a04" },
    approved: { label: t.claimApp.statusApproved, bg: "#dcfce7", color: "#16a34a" },
    rejected: { label: t.claimApp.statusRejected, bg: "#fee2e2", color: "#ef4444" },
  };

  const { tip, q, trimis } = await searchParams;
  const type = tip === "business" ? "business" : "vet";
  const query = (q ?? "").trim();

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  let results: { id: string; name: string; city: string | null; address: string | null; category?: string }[] = [];
  if (query.length >= 2) {
    if (type === "vet") {
      const { data } = await supabase
        .from("vets")
        .select("id, clinic_name, city, address")
        .is("user_id", null)
        .eq("country", "RO")
        .ilike("clinic_name", `%${query}%`)
        .limit(20);
      results = (data ?? []).map((v) => ({ id: v.id, name: v.clinic_name, city: v.city, address: v.address }));
    } else {
      const { data } = await supabase
        .from("business_listings")
        .select("id, name, city, address, category")
        .is("user_id", null)
        .eq("country", "RO")
        .ilike("name", `%${query}%`)
        .limit(20);
      results = (data ?? []).map((b) => ({ id: b.id, name: b.name, city: b.city, address: b.address, category: b.category }));
    }
  }

  const { data: myClaims } = await supabase
    .from("listing_claims")
    .select("id, listing_type, vet_id, business_listing_id, status, created_at, admin_note")
    .eq("claimant_id", user.id)
    .order("created_at", { ascending: false });

  const vetIds = (myClaims ?? []).filter((c) => c.listing_type === "vet" && c.vet_id).map((c) => c.vet_id as string);
  const businessIds = (myClaims ?? []).filter((c) => c.listing_type === "business_listing" && c.business_listing_id).map((c) => c.business_listing_id as string);

  const [{ data: claimVets }, { data: claimBusinesses }] = await Promise.all([
    vetIds.length > 0 ? supabase.from("vets").select("id, clinic_name").in("id", vetIds) : Promise.resolve({ data: [] as { id: string; clinic_name: string }[] }),
    businessIds.length > 0 ? supabase.from("business_listings").select("id, name").in("id", businessIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);

  const vetNameById = new Map((claimVets ?? []).map((v) => [v.id, v.clinic_name]));
  const businessNameById = new Map((claimBusinesses ?? []).map((b) => [b.id, b.name]));

  const inputStyle = { borderColor: "var(--card-border)", color: "var(--foreground)", background: "var(--card-bg)" };

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
          <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
            {t.claimApp.title}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.claimApp.subtitle}
          </p>

          {trimis === "1" && (
            <div className="mt-4 rounded-2xl border p-4 text-sm" style={{ borderColor: "#16a34a", background: "#f0fdf4", color: "#16a34a" }}>
              {t.claimApp.submittedBanner}
            </div>
          )}

          <form className="mt-6 flex flex-col gap-3 sm:flex-row" method="GET">
            <select name="tip" defaultValue={type} className="min-h-11 rounded-xl border px-3 text-sm" style={inputStyle}>
              <option value="vet">🏥 {t.claimApp.typeVetLabel}</option>
              <option value="business">🏷️ {t.claimApp.typeBusinessLabel}</option>
            </select>
            <input
              name="q"
              defaultValue={query}
              placeholder={t.claimApp.searchPlaceholder}
              className="min-h-11 flex-1 rounded-xl border px-4 text-sm"
              style={inputStyle}
            />
            <button type="submit" className="min-h-11 rounded-full px-6 text-sm font-semibold text-white" style={{ background: "var(--primary)" }}>
              {t.claimApp.searchButton}
            </button>
          </form>

          {query.length >= 2 && (
            <section className="mt-5">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
                {results.length} {results.length === 1 ? t.claimApp.resultUnclaimedSingular : t.claimApp.resultUnclaimedPlural}
              </h2>
              {results.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {results.map((r) => (
                    <Link
                      key={r.id}
                      href={`/revendica/${type}/${r.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm hover:border-primary/40 transition-colors"
                      style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold" style={{ color: "var(--foreground)" }}>{r.name}</p>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                          {[r.address, r.city].filter(Boolean).join(", ") || t.claimApp.noAddressLabel}
                        </p>
                      </div>
                      <span style={{ color: "var(--primary)" }}>{t.claimApp.claimCta}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
                  {t.claimApp.noResultsPrefix}{query}{t.claimApp.noResultsSuffix}
                </p>
              )}
            </section>
          )}

          <section className="mt-8">
            <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
              {t.claimApp.myRequestsTitle}
            </h2>
            {(myClaims ?? []).length > 0 ? (
              <div className="flex flex-col gap-2">
                {(myClaims ?? []).map((c) => {
                  const badge = STATUS_LABELS[c.status] ?? STATUS_LABELS.pending;
                  const name = c.listing_type === "vet"
                    ? vetNameById.get(c.vet_id as string) ?? t.claimApp.vetFallbackName
                    : businessNameById.get(c.business_listing_id as string) ?? t.claimApp.businessFallbackName;
                  const meta = c.listing_type === "vet" ? TYPE_LABELS.vet : TYPE_LABELS.business;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm"
                      style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold" style={{ color: "var(--foreground)" }}>{meta.emoji} {name}</p>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                          {t.claimApp.submittedPrefix} {new Date(c.created_at).toLocaleDateString("ro-RO")}
                          {c.admin_note ? ` · ${c.admin_note}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold" style={{ background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
                {t.claimApp.noRequestsYet}
              </p>
            )}
          </section>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
