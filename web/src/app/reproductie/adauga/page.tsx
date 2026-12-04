import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createBreedingListing } from "../actions";
import BackLink from "@/components/BackLink";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import ImageUpload from "@/components/ImageUpload";
import { getT, type Locale } from "@/lib/i18n";

const inputClass = "min-h-11 rounded-xl border px-4 text-sm";
const inputStyle = { borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" };

export default async function AdaugaReproductiePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
          <BackLink href="/reproductie" label={t.breedingApp.backLinkLabel} />
          <h1 className="text-xl font-bold sm:text-2xl mt-2" style={{ color: "var(--foreground)" }}>
            {t.breedingApp.addPageTitle}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.breedingApp.addPageSubtitle}
          </p>

          <form action={createBreedingListing} className="mt-6 flex flex-col gap-4">
            <input name="title" placeholder={t.breedingApp.namePlaceholder} required className={inputClass} style={inputStyle} />
            <textarea name="description" placeholder={t.breedingApp.descriptionPlaceholder} rows={4} className="rounded-xl border p-4 text-sm" style={inputStyle} />

            <div className="grid grid-cols-2 gap-4">
              <select name="species" className={inputClass} style={inputStyle} defaultValue="caine">
                <option value="caine">🐶 {t.breedingApp.speciesOptionDog}</option>
                <option value="pisica">🐱 {t.breedingApp.speciesOptionCat}</option>
                <option value="altele">🦜 {t.breedingApp.speciesOptionOther}</option>
              </select>
              <select name="gender" className={inputClass} style={inputStyle} defaultValue="">
                <option value="">{t.breedingApp.genderUnspecified}</option>
                <option value="mascul">{t.breedingApp.genderMale}</option>
                <option value="femela">{t.breedingApp.genderFemale}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input name="breed" placeholder={t.breedingApp.breedPlaceholder} className={inputClass} style={inputStyle} />
              <input name="age_years" type="number" min="0" max="30" placeholder={t.breedingApp.agePlaceholder} className={inputClass} style={inputStyle} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input name="city" placeholder={t.breedingApp.cityPlaceholder} className={inputClass} style={inputStyle} />
              <input name="price_info" placeholder={t.breedingApp.pricePlaceholder} className={inputClass} style={inputStyle} />
            </div>

            <input name="health_tests" placeholder={t.breedingApp.healthTestsPlaceholder} className={inputClass} style={inputStyle} />
            <textarea name="pedigree_info" placeholder={t.breedingApp.pedigreeInfoPlaceholder} rows={3} className="rounded-xl border p-4 text-sm" style={inputStyle} />

            <div className="rounded-2xl border p-4" style={{ borderColor: "var(--card-border)" }}>
              <label className="flex items-center gap-2 text-sm font-medium mb-3" style={{ color: "var(--foreground)" }}>
                <input type="checkbox" name="is_champion" /> 🏆 {t.breedingApp.championBadgeText}
              </label>
              <input name="awards" placeholder={t.breedingApp.awardsPlaceholder} className={inputClass} style={inputStyle} />
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs" style={{ color: "var(--muted)" }}>{t.breedingApp.littersCountLabel}</label>
                  <input name="litters_count" type="number" min="0" max="50" defaultValue="0" className={`${inputClass} w-full mt-1`} style={inputStyle} />
                </div>
                <div>
                  <label className="text-xs" style={{ color: "var(--muted)" }}>{t.breedingApp.offspringCountLabel}</label>
                  <input name="offspring_count" type="number" min="0" max="500" defaultValue="0" className={`${inputClass} w-full mt-1`} style={inputStyle} />
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.breedingApp.photosLabel}</p>
              <div className="flex flex-col gap-3">
                <ImageUpload name="photo_url" label={t.breedingApp.coverPhotoLabel} />
                <ImageUpload name="photos" label={t.breedingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.breedingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.breedingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.breedingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.breedingApp.galleryPhotoLabel} />
              </div>
            </div>

            <button className="min-h-11 self-start rounded-full bg-primary px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90">
              {t.breedingApp.publishCta}
            </button>
          </form>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
