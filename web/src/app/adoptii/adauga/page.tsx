import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createListing } from "./actions";
import ImageUpload from "@/components/ImageUpload";
import { SPECIES_OPTIONS } from "@/lib/species";
import { getT, type Locale } from "@/lib/i18n";

export default async function AdaugaAdoptiePage() {
  const supabase = await createClient();
  const user = await getUser();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-xl font-bold sm:text-2xl">{t.adoptionApp.addPage.heading}</h1>

      <form action={createListing} className="mt-6 flex flex-col gap-4">
        <input
          name="name"
          placeholder={t.adoptionApp.addPage.namePlaceholder}
          required
          className="min-h-11 rounded-xl border px-4"
        />

        <div className="grid grid-cols-2 gap-4">
          <select name="species" required className="min-h-11 rounded-xl border px-4">
            <option value="">{t.adoptionApp.addPage.speciesDefaultOption}</option>
            {SPECIES_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            name="breed"
            placeholder={t.adoptionApp.addPage.breedPlaceholder}
            className="min-h-11 rounded-xl border px-4"
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <input
            name="age_years"
            type="number"
            min="0"
            step="0.5"
            placeholder={t.adoptionApp.addPage.agePlaceholder}
            className="min-h-11 rounded-xl border px-4"
          />
          <select name="sex" className="min-h-11 rounded-xl border px-4">
            <option value="unknown">{t.adoptionApp.addPage.sexUnknownOption}</option>
            <option value="male">{t.adoptionApp.addPage.sexMaleOption}</option>
            <option value="female">{t.adoptionApp.addPage.sexFemaleOption}</option>
          </select>
          <select name="size" className="min-h-11 rounded-xl border px-4">
            <option value="small">{t.adoptionApp.addPage.sizeSmallOption}</option>
            <option value="medium">{t.adoptionApp.addPage.sizeMediumOption}</option>
            <option value="large">{t.adoptionApp.addPage.sizeLargeOption}</option>
          </select>
        </div>

        <input
          name="city"
          placeholder={t.adoptionApp.addPage.cityPlaceholder}
          className="min-h-11 rounded-xl border px-4"
        />

        <ImageUpload name="photo_url" label={t.adoptionApp.addPage.photoLabel} />

        <textarea
          name="description"
          placeholder={t.adoptionApp.addPage.descriptionPlaceholder}
          rows={5}
          className="rounded-xl border p-4"
        />

        <button
          type="submit"
          className="min-h-11 rounded-full bg-primary px-5 font-semibold text-white"
        >
          {t.adoptionApp.addPage.submit}
        </button>
      </form>
    </main>
  );
}
