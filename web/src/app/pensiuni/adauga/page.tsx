import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";
import { registerPensiune } from "../actions";
import BackLink from "@/components/BackLink";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import ImageUpload from "@/components/ImageUpload";

const inputClass = "min-h-11 rounded-xl border px-4 text-sm";
const inputStyle = { borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" };

export default async function AdaugaPensiunePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const SERVICES = [
    { id: "boarding", label: t.boardingApp.services.boarding },
    { id: "daycare", label: t.boardingApp.services.daycare },
    { id: "sitting_at_sitter", label: t.boardingApp.services.sittingAtSitter },
    { id: "sitting_at_owner", label: t.boardingApp.services.sittingAtOwner },
    { id: "home_visits", label: t.boardingApp.services.homeVisits },
    { id: "dog_walking", label: t.boardingApp.services.dogWalking },
    { id: "transport", label: t.boardingApp.services.transport },
  ];

  const AMENITIES = [
    { id: "curte", label: t.boardingApp.amenities.yard },
    { id: "climatizare", label: t.boardingApp.amenities.ac },
    { id: "webcam_live", label: t.boardingApp.amenities.webcamLive },
    { id: "supraveghere_24_7", label: t.boardingApp.amenities.surveillance247 },
    { id: "plimbari_zilnice", label: t.boardingApp.amenities.dailyWalks },
    { id: "ingrijire_medicala", label: t.boardingApp.amenities.medicalCare },
    { id: "grooming_inclus", label: t.boardingApp.amenities.groomingIncluded },
    { id: "transport_inclus", label: t.boardingApp.amenities.transportIncluded },
    { id: "camere_individuale", label: t.boardingApp.amenities.privateRooms },
    { id: "zona_joaca", label: t.boardingApp.amenities.playArea },
  ];

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
          <BackLink href="/pensiuni" label={t.boardingApp.backLabel} />
          <h1 className="text-xl font-bold sm:text-2xl mt-2" style={{ color: "var(--foreground)" }}>
            {t.boardingApp.addTitle}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.boardingApp.addSubtitle}
          </p>

          <form action={registerPensiune} className="mt-6 flex flex-col gap-4">
            <input name="title" placeholder={t.boardingApp.namePlaceholder} required className={inputClass} style={inputStyle} />
            <textarea name="description" placeholder={t.boardingApp.descriptionPlaceholder} rows={4} className="rounded-xl border p-4 text-sm" style={inputStyle} />

            <div className="grid grid-cols-2 gap-4">
              <input name="city" placeholder={t.boardingApp.cityPlaceholder} required className={inputClass} style={inputStyle} />
              <input name="phone" placeholder={t.boardingApp.phonePlaceholder} className={inputClass} style={inputStyle} />
            </div>
            <input name="address" placeholder={t.boardingApp.addressPlaceholder} className={inputClass} style={inputStyle} />

            <div className="grid grid-cols-2 gap-4">
              <input name="price_from" type="number" min="0" step="1" placeholder={t.boardingApp.priceFromPlaceholder} className={inputClass} style={inputStyle} />
              <select name="price_unit" className={inputClass} style={inputStyle} defaultValue="day">
                <option value="day">{t.boardingApp.priceUnitOptions.day}</option>
                <option value="night">{t.boardingApp.priceUnitOptions.night}</option>
                <option value="hour">{t.boardingApp.priceUnitOptions.hour}</option>
                <option value="visit">{t.boardingApp.priceUnitOptions.visit}</option>
                <option value="walk">{t.boardingApp.priceUnitOptions.walk}</option>
              </select>
            </div>
            <input name="max_pets" type="number" min="1" max="50" placeholder={t.boardingApp.maxPetsPlaceholder} className={inputClass} style={inputStyle} />

            <div className="flex flex-wrap gap-4 text-sm" style={{ color: "var(--foreground)" }}>
              <label className="flex items-center gap-2"><input type="checkbox" name="accepts_dogs" defaultChecked /> {t.boardingApp.acceptsDogs}</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="accepts_cats" defaultChecked /> {t.boardingApp.acceptsCats}</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="accepts_other" /> {t.boardingApp.acceptsOther}</label>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.boardingApp.servicesLabel}</p>
              <div className="flex flex-wrap gap-3 text-sm" style={{ color: "var(--foreground)" }}>
                {SERVICES.map((s) => (
                  <label key={s.id} className="flex items-center gap-2">
                    <input type="checkbox" name="services" value={s.id} /> {s.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.boardingApp.amenitiesLabel}</p>
              <div className="flex flex-wrap gap-3 text-sm" style={{ color: "var(--foreground)" }}>
                {AMENITIES.map((a) => (
                  <label key={a.id} className="flex items-center gap-2">
                    <input type="checkbox" name="amenities" value={a.id} /> {a.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.boardingApp.photosLabel}</p>
              <div className="flex flex-col gap-3">
                <ImageUpload name="photo_url" label={t.boardingApp.coverPhotoLabel} />
                <ImageUpload name="photos" label={t.boardingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.boardingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.boardingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.boardingApp.galleryPhotoLabel} />
                <ImageUpload name="photos" label={t.boardingApp.galleryPhotoLabel} />
              </div>
            </div>

            <button className="min-h-11 self-start rounded-full bg-primary px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90">
              {t.boardingApp.publishButton}
            </button>
          </form>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
