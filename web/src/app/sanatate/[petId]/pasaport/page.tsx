import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import BackLink from "@/components/BackLink";
import { getT, type Locale, type Translations } from "@/lib/i18n";

function ageString(birthDate: string | null, t: Translations): string {
  if (!birthDate) return t.healthApp.unknownAgeLabel;
  const years = Math.floor((Date.now() - new Date(birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  return `${years} ${years === 1 ? t.healthApp.yearSingular : t.healthApp.yearPlural}`;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b last:border-b-0" style={{ borderColor: "var(--card-border)" }}>
      <span className="text-sm" style={{ color: "var(--muted)" }}>{label}</span>
      <span className="text-sm font-semibold text-right" style={{ color: "var(--foreground)" }}>{children}</span>
    </div>
  );
}

function StatusBadge({ ok, t }: { ok: boolean; t: Translations }) {
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
      style={
        ok
          ? { background: "color-mix(in srgb, #16a34a 14%, transparent)", color: "#16a34a" }
          : { background: "color-mix(in srgb, #6b7280 14%, transparent)", color: "#6b7280" }
      }
    >
      {ok ? t.healthApp.yesLabel : t.healthApp.noLabel}
    </span>
  );
}

export default async function PasaportPage({
  params,
}: {
  params: Promise<{ petId: string }>;
}) {
  const { petId } = await params;
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: pet } = await supabase
    .from("pets")
    .select(
      "id, name, species, breed, sex, birth_date, photo_url, pedigree_registered, pedigree_registry, pedigree_number, oug50_microchip, oug50_registration, oug50_insurance, oug50_category"
    )
    .eq("id", petId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!pet) notFound();

  const { data: vaccinations } = await supabase
    .from("medical_records")
    .select("id, title, record_date, next_due_date, notes")
    .eq("pet_id", petId)
    .eq("type", "vaccination")
    .order("record_date", { ascending: false });

  const rabiesShots = (vaccinations ?? []).filter((v) => v.title.toLowerCase().includes("rab"));

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
          <BackLink href={`/sanatate/${petId}`} label={pet.name} />

          <div className="mt-2 mb-6 flex items-center gap-3">
            <span className="text-3xl">🛂</span>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
                {t.healthApp.passportCtaTitle}
              </h1>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{pet.name}</p>
            </div>
          </div>

          {/* Identity */}
          <section
            className="rounded-2xl border p-4 mb-6"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <h2 className="text-sm font-bold uppercase tracking-widest mb-1" style={{ color: "var(--muted)" }}>
              {t.healthApp.identificationHeading}
            </h2>
            <Row label={t.healthApp.speciesBreedLabel}>{pet.breed ? `${pet.breed} (${pet.species})` : pet.species}</Row>
            <Row label={t.healthApp.sexRowLabel}>{pet.sex === "male" ? t.healthApp.maleLabel : pet.sex === "female" ? t.healthApp.femaleLabel : t.healthApp.unknownSexLabel}</Row>
            <Row label={t.healthApp.ageLabelRow}>{ageString(pet.birth_date, t)}</Row>
            <Row label={t.healthApp.microchipLabel}><StatusBadge ok={pet.oug50_microchip} t={t} /></Row>
          </section>

          {/* Pedigree */}
          <section
            className="rounded-2xl border p-4 mb-6"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <h2 className="text-sm font-bold uppercase tracking-widest mb-1" style={{ color: "var(--muted)" }}>
              {t.healthApp.pedigreeHeading}
            </h2>
            <Row label={t.healthApp.pedigreeRegisteredLabel}><StatusBadge ok={pet.pedigree_registered} t={t} /></Row>
            {pet.pedigree_registered && (
              <>
                <Row label={t.healthApp.registryLabel}>{pet.pedigree_registry ?? "—"}</Row>
                <Row label={t.healthApp.pedigreeNumberLabel}>{pet.pedigree_number ?? "—"}</Row>
              </>
            )}
          </section>

          {/* OUG 55/2002 compliance, only if relevant */}
          {pet.oug50_category > 0 && (
            <section
              className="rounded-2xl border p-4 mb-6"
              style={{
                background: "color-mix(in srgb, #d97706 6%, transparent)",
                borderColor: "color-mix(in srgb, #d97706 20%, transparent)",
              }}
            >
              <h2 className="text-sm font-bold uppercase tracking-widest mb-1" style={{ color: "#d97706" }}>
                {t.healthApp.complianceHeadingPrefix} {pet.oug50_category}
              </h2>
              <Row label={t.healthApp.registrationLabel}>{<StatusBadge ok={pet.oug50_registration} t={t} />}</Row>
              <Row label={t.healthApp.liabilityInsuranceLabel}>{<StatusBadge ok={pet.oug50_insurance} t={t} />}</Row>
            </section>
          )}

          {/* Vaccinations */}
          <section
            className="rounded-2xl border p-4"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                {t.healthApp.vaccinationsHeading} {rabiesShots.length > 0 ? t.healthApp.vaccinationsIncludingRabiesSuffix : ""}
              </h2>
              <Link href={`/sanatate/${petId}/adauga`} className="text-xs font-semibold text-primary hover:underline">
                {t.healthApp.pillAdd}
              </Link>
            </div>
            {vaccinations && vaccinations.length > 0 ? (
              vaccinations.map((v) => (
                <Row key={v.id} label={new Date(v.record_date).toLocaleDateString("ro-RO")}>
                  {v.title}
                </Row>
              ))
            ) : (
              <p className="py-4 text-sm text-center" style={{ color: "var(--muted)" }}>
                {t.healthApp.noVaccinationsYet}
              </p>
            )}
          </section>

          <p className="mt-6 text-xs text-center" style={{ color: "var(--muted)" }}>
            {t.healthApp.disclaimerText}
          </p>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
