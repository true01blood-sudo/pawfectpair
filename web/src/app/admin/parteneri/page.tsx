import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { addExternalPartner, togglePartnerActive, deleteExternalPartner } from "../actions";

const CATEGORY_LABELS: Record<string, { label: string; emoji: string }> = {
  telemedicina: { label: "Telemedicină veterinară (PetSOS)", emoji: "🩺" },
  asigurare: { label: "Asigurări (afiliat)", emoji: "🛡️" },
  donatii: { label: "Donații (/donatii)", emoji: "💛" },
};

type PartnerRow = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  logo_emoji: string;
  cta_label: string;
  url: string;
  active: boolean;
};

export default async function AdminParteneriPage() {
  const { supabase } = await requireAdminModule("parteneri");

  const { data: partnersData } = await supabase
    .from("external_partners")
    .select("id, category, name, description, logo_emoji, cta_label, url, active")
    .order("category", { ascending: true })
    .order("sort_order", { ascending: true });

  const partners = (partnersData ?? []) as PartnerRow[];
  const inputStyle = { borderColor: "var(--card-border)", color: "var(--foreground)", background: "var(--card-bg)" };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: "Acasă" }, { href: "/profil", label: "Profil" }, { href: "/admin", label: "Panou Admin" }, { label: "Parteneri" }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
        Parteneri externi (admin)
      </h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        Linkuri de afiliere/recomandare către telemedicină veterinară (afișate pe /sos) și asigurători (afișate pe
        /asigurare). Platforma nu procesează nicio plată pentru aceste parteneriate — doar linkul către partener.
      </p>

      <section className="mt-6">
        {(["telemedicina", "asigurare", "donatii"] as const).map((cat) => {
          const catPartners = partners.filter((p) => p.category === cat);
          return (
            <div key={cat} className="mb-6">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
                {CATEGORY_LABELS[cat].emoji} {CATEGORY_LABELS[cat].label}
              </h2>
              {catPartners.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {catPartners.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm"
                      style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                    >
                      <div className="min-w-0">
                        <p className="font-medium" style={{ color: "var(--foreground)" }}>
                          {p.logo_emoji} {p.name}
                          {!p.active && (
                            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">Inactiv</span>
                          )}
                        </p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          {p.description ?? "Fără descriere"} · <a href={p.url} target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: "var(--primary)" }}>{p.url}</a>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <form action={togglePartnerActive.bind(null, p.id, !p.active)}>
                          <button className="min-h-8 flex items-center rounded-full border px-3 text-xs transition-colors hover:border-primary/40" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}>
                            {p.active ? "Dezactivează" : "Activează"}
                          </button>
                        </form>
                        <form action={deleteExternalPartner.bind(null, p.id)}>
                          <button className="text-xs text-red-500 hover:underline">Șterge</button>
                        </form>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed p-4 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
                  Niciun partener adăugat la această categorie.
                </p>
              )}
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border p-5" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
        <h2 className="font-semibold mb-3" style={{ color: "var(--foreground)" }}>Adaugă partener nou</h2>
        <form action={addExternalPartner} className="flex flex-col gap-3">
          <select name="category" required className="min-h-11 rounded-xl border px-3 text-sm" style={inputStyle}>
            <option value="telemedicina">🩺 Telemedicină veterinară (PetSOS)</option>
            <option value="asigurare">🛡️ Asigurări (afiliat)</option>
            <option value="donatii">💛 Donații (/donatii)</option>
          </select>
          <input name="name" required placeholder="Nume partener" className="min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
          <input name="description" placeholder="Descriere scurtă (opțional)" className="min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
          <div className="flex gap-3">
            <input name="logo_emoji" placeholder="🤝" defaultValue="🤝" className="min-h-11 w-20 rounded-xl border px-3 text-center text-sm" style={inputStyle} />
            <input name="cta_label" placeholder="Text buton" defaultValue="Vezi oferta" className="min-h-11 flex-1 rounded-xl border px-4 text-sm" style={inputStyle} />
          </div>
          <input name="url" type="url" required placeholder="https://partener.ro/link-afiliat" className="min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
          <button type="submit" className="self-start rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ background: "var(--primary)" }}>
            Adaugă partener
          </button>
        </form>
      </section>
    </main>
  );
}
