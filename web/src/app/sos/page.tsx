import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import BottomNav from "@/components/BottomNav";
import { logSosEvent } from "./actions";
import PageBanner from "@/components/PageBanner";
import AppShell from "@/components/AppShell";
import { getT, type Locale } from "@/lib/i18n";

export default async function SosPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: myPetsBase } = await supabase
    .from("pets")
    .select("id, name")
    .eq("owner_id", user.id);

  const { data: privateFields } = await supabase.rpc("get_my_pets_private_fields") as {
    data: { pet_id: string; emergency_contact_name: string | null; emergency_contact_phone: string | null }[] | null;
  };
  const privateByPet = new Map((privateFields ?? []).map((p) => [p.pet_id, p]));
  const myPets = (myPetsBase ?? []).map((p) => ({
    ...p,
    emergency_contact_name: privateByPet.get(p.id)?.emergency_contact_name ?? null,
    emergency_contact_phone: privateByPet.get(p.id)?.emergency_contact_phone ?? null,
  }));

  const { data: vets } = await supabase
    .from("vets")
    .select("id, clinic_name, city, phone")
    .not("phone", "is", null)
    .eq("country", "RO")
    .limit(10);

  const { data: telemedicinePartners } = await supabase
    .from("external_partners")
    .select("id, name, description, logo_emoji, cta_label, url")
    .eq("category", "telemedicina")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  return (
    <>
      <AppShell>
        <main
        className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
        <PageBanner src="/images/pexels-sos.jpg" alt={t.sosApp.bannerAlt} title={t.sosApp.bannerTitle} subtitle={t.sosApp.bannerSubtitle} />
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t.sosApp.introText}
        </p>

        {(!myPets || myPets.length === 0) ? (
          <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>
            {t.sosApp.noPetsPrefix} <a href="/profil" className="text-primary underline">{t.sosApp.noPetsLinkLabel}</a>.
          </p>
        ) : (
          <form
            action={logSosEvent}
            className="mt-6 flex flex-col gap-3 rounded-2xl border p-4"
            style={{ borderColor: "color-mix(in srgb, #ef4444 30%, transparent)", background: "color-mix(in srgb, #ef4444 6%, var(--card-bg))" }}
          >
            <select
              name="pet_id"
              required
              className="min-h-11 rounded-xl border px-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
            >
              <option value="">{t.sosApp.selectPetPlaceholder}</option>
              {myPets.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select
              name="type"
              required
              className="min-h-11 rounded-xl border px-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
            >
              <option value="medical">{t.sosApp.typeOptionMedical}</option>
              <option value="danger">{t.sosApp.typeOptionDanger}</option>
              <option value="lost">{t.sosApp.typeOptionLost}</option>
            </select>
            <input
              name="notes"
              placeholder={t.sosApp.notesPlaceholder}
              className="min-h-11 rounded-xl border px-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
            />
            <button className="min-h-11 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
              {t.sosApp.activateButton}
            </button>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              {t.sosApp.notesHint}
            </p>
          </form>
        )}

        <section className="mt-8">
          <h2 className="mb-3 font-semibold" style={{ color: "var(--foreground)" }}>{t.sosApp.firstAidGuideTitle}</h2>
          <div className="flex flex-col gap-3 text-sm">
            {[
              { title: t.sosApp.firstAidBleedingTitle, text: t.sosApp.firstAidBleedingText },
              { title: t.sosApp.firstAidPoisonTitle, text: t.sosApp.firstAidPoisonText },
              { title: t.sosApp.firstAidSeizureTitle, text: t.sosApp.firstAidSeizureText },
              { title: t.sosApp.firstAidHeatTitle, text: t.sosApp.firstAidHeatText },
            ].map((g) => (
              <div key={g.title} className="rounded-xl border p-3" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
                <p className="font-medium" style={{ color: "var(--foreground)" }}>{g.title}</p>
                <p style={{ color: "var(--muted)" }}>{g.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
            {t.sosApp.firstAidDisclaimer}
          </p>
        </section>

        <section className="mt-8">
          <h2 className="mb-3 font-semibold" style={{ color: "var(--foreground)" }}>{t.sosApp.clinicsTitle}</h2>
          {vets && vets.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {vets.map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border p-3 text-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <span style={{ color: "var(--foreground)" }}>{v.clinic_name} {v.city && `· ${v.city}`}</span>
                  <a href={`tel:${v.phone}`} className="min-h-11 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90">
                    {t.sosApp.callNowButton}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: "var(--muted)" }}>{t.sosApp.noClinicsText}</p>
          )}
        </section>

        {telemedicinePartners && telemedicinePartners.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-1 font-semibold" style={{ color: "var(--foreground)" }}>{t.sosApp.telemedicineTitle}</h2>
            <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>
              {t.sosApp.telemedicineSubtitle}
            </p>
            <div className="flex flex-col gap-2">
              {telemedicinePartners.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm transition-colors hover:border-primary/40"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-semibold" style={{ color: "var(--foreground)" }}>{p.logo_emoji} {p.name}</p>
                    {p.description && (
                      <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{p.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white">
                    {p.cta_label}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}
      </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
