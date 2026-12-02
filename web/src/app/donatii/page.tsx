import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "Susține Pet Care Services",
  description: "Susține dezvoltarea Pet Care Services printr-o donație.",
};

export default async function DonatiiPage() {
  const supabase = await createClient();

  const { data: donationPartners } = await supabase
    .from("external_partners")
    .select("id, name, description, logo_emoji, cta_label, url")
    .eq("category", "donatii")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6 pb-24 md:pb-8">
          <div className="text-center">
            <p className="text-4xl mb-3">💛</p>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
              Susține Pet Care Services
            </h1>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              Pet Care Services este construit și întreținut independent, cu drag pentru fiecare lăbuță. Dacă
              aplicația te ajută pe tine și pe animalul tău, poți susține dezvoltarea ei printr-una din variantele de
              mai jos — complet opțional, fără niciun beneficiu suplimentar în schimb, doar recunoștința noastră.
            </p>
          </div>

          {donationPartners && donationPartners.length > 0 ? (
            <div className="mt-8 flex flex-col gap-2">
              {donationPartners.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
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
          ) : (
            <p className="mt-8 rounded-2xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
              Nicio variantă de susținere disponibilă momentan.
            </p>
          )}
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
