import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { approveListingClaim, rejectListingClaim } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

const STATUS_COLORS: Record<string, string> = {
  pending: "#d97706",
  approved: "#16a34a",
  rejected: "#ef4444",
};

type ClaimRow = {
  id: string;
  listing_type: "vet" | "business_listing";
  vet_id: string | null;
  business_listing_id: string | null;
  claimant_id: string;
  contact_phone: string;
  note: string | null;
  proof_url: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};

export default async function AdminRevendicariPage() {
  const { supabase } = await requireAdminModule("revendicari");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const STATUS_LABELS: Record<string, string> = {
    pending: t.adminOpsApp.revendicari.statusLabels.pending,
    approved: t.adminOpsApp.revendicari.statusLabels.approved,
    rejected: t.adminOpsApp.revendicari.statusLabels.rejected,
  };

  const { data: claimsData } = await supabase
    .from("listing_claims")
    .select("id, listing_type, vet_id, business_listing_id, claimant_id, contact_phone, note, proof_url, status, admin_note, created_at")
    .order("created_at", { ascending: false });

  const claims = (claimsData ?? []) as ClaimRow[];

  const vetIds = claims.filter((c) => c.listing_type === "vet" && c.vet_id).map((c) => c.vet_id as string);
  const businessIds = claims.filter((c) => c.listing_type === "business_listing" && c.business_listing_id).map((c) => c.business_listing_id as string);
  const claimantIds = Array.from(new Set(claims.map((c) => c.claimant_id)));

  const [{ data: vetsData }, { data: businessData }, { data: profilesData }] = await Promise.all([
    vetIds.length > 0 ? supabase.from("vets").select("id, clinic_name, city").in("id", vetIds) : Promise.resolve({ data: [] as { id: string; clinic_name: string; city: string | null }[] }),
    businessIds.length > 0 ? supabase.from("business_listings").select("id, name, city, category").in("id", businessIds) : Promise.resolve({ data: [] as { id: string; name: string; city: string | null; category: string }[] }),
    claimantIds.length > 0 ? supabase.from("profiles").select("id, full_name").in("id", claimantIds) : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
  ]);

  const vetById = new Map((vetsData ?? []).map((v) => [v.id, v]));
  const businessById = new Map((businessData ?? []).map((b) => [b.id, b]));
  const profileById = new Map((profilesData ?? []).map((p) => [p.id, p]));

  function describe(c: ClaimRow) {
    if (c.listing_type === "vet" && c.vet_id) {
      const v = vetById.get(c.vet_id);
      return { name: v?.clinic_name ?? t.adminOpsApp.revendicari.vetNameFallback, city: v?.city ?? null, kind: t.adminOpsApp.revendicari.vetKind };
    }
    if (c.business_listing_id) {
      const b = businessById.get(c.business_listing_id);
      return { name: b?.name ?? t.adminOpsApp.revendicari.listingNameFallback, city: b?.city ?? null, kind: `🏷️ ${b?.category ?? t.adminOpsApp.revendicari.listingCategoryFallback}` };
    }
    return { name: t.adminOpsApp.revendicari.listingNameFallback, city: null, kind: t.adminOpsApp.revendicari.unknownKind };
  }

  const pending = claims.filter((c) => c.status === "pending");
  const reviewed = claims.filter((c) => c.status !== "pending");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: t.adminOpsApp.breadcrumb.home }, { href: "/profil", label: t.adminOpsApp.breadcrumb.profile }, { href: "/admin", label: t.adminOpsApp.breadcrumb.panel }, { label: t.adminOpsApp.revendicari.breadcrumbLabel }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
        {t.adminOpsApp.revendicari.title}
      </h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        {(pending.length === 1 ? t.adminOpsApp.revendicari.pendingCountSingular : t.adminOpsApp.revendicari.pendingCountPlural).replace("{count}", String(pending.length))}
      </p>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.revendicari.pendingHeading}
        </h2>
        {pending.length > 0 ? (
          <div className="flex flex-col gap-3">
            {pending.map((c) => {
              const d = describe(c);
              const claimant = profileById.get(c.claimant_id);
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 rounded-2xl border p-4"
                  style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
                >
                  <div className="flex items-start gap-3">
                    {c.proof_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.proof_url} alt={t.adminOpsApp.revendicari.proofAlt} className="h-16 w-16 rounded-xl object-cover shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold" style={{ color: "var(--primary)" }}>{d.kind}</p>
                      <p className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>{d.name}{d.city ? ` · ${d.city}` : ""}</p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                        {t.adminOpsApp.revendicari.requesterLabel}: {claimant?.full_name ?? t.adminOpsApp.revendicari.requesterFallback} · 📞 {c.contact_phone} · {new Date(c.created_at).toLocaleDateString("ro-RO")}
                      </p>
                      {c.note && (
                        <p className="text-xs mt-1 italic" style={{ color: "var(--muted)" }}>&bdquo;{c.note}&rdquo;</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={approveListingClaim.bind(null, c.id)}>
                      <button className="min-h-9 rounded-full bg-primary px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90">
                        {t.adminOpsApp.revendicari.approveButton}
                      </button>
                    </form>
                    <form action={rejectListingClaim.bind(null, c.id)} className="flex items-center gap-2">
                      <input
                        name="admin_note"
                        placeholder={t.adminOpsApp.revendicari.rejectReasonPlaceholder}
                        className="min-h-9 rounded-full border px-3 text-xs"
                        style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
                      />
                      <button
                        type="submit"
                        className="min-h-9 rounded-full border px-4 text-xs font-medium transition-colors hover:border-red-300 hover:text-red-500"
                        style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                      >
                        {t.adminOpsApp.revendicari.rejectButton}
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
            {t.adminOpsApp.revendicari.emptyPending}
          </p>
        )}
      </section>

      {reviewed.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
            {t.adminOpsApp.revendicari.reviewedHeading}
          </h2>
          <div className="flex flex-col gap-2">
            {reviewed.map((c) => {
              const d = describe(c);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border p-3 text-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <span style={{ color: "var(--foreground)" }}>{d.kind} — {d.name}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0"
                    style={{ background: `color-mix(in srgb, ${STATUS_COLORS[c.status]} 14%, transparent)`, color: STATUS_COLORS[c.status] }}
                  >
                    {STATUS_LABELS[c.status] ?? c.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
