import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createEvent } from "../actions";
import BackLink from "@/components/BackLink";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import ImageUpload from "@/components/ImageUpload";
import { getT, type Locale } from "@/lib/i18n";

const inputClass = "min-h-11 rounded-xl border px-4 text-sm";
const inputStyle = { borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" };

export default async function CreeazaEvenimentPage() {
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
          <BackLink href="/evenimente" label={t.eventsApp.create.backLabel} />
          <h1 className="text-xl font-bold sm:text-2xl mt-2" style={{ color: "var(--foreground)" }}>
            {t.eventsApp.create.title}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.eventsApp.create.subtitle}
          </p>

          <form action={createEvent} className="mt-6 flex flex-col gap-4">
            <input name="title" placeholder={t.eventsApp.create.titlePlaceholder} required className={inputClass} style={inputStyle} />
            <textarea name="description" placeholder={t.eventsApp.create.descriptionPlaceholder} rows={4} className="rounded-xl border p-4 text-sm" style={inputStyle} />

            <div className="grid grid-cols-2 gap-4">
              <select name="event_type" className={inputClass} style={inputStyle} defaultValue="meetup">
                <option value="meetup">👋 {t.eventsApp.typeLabels.meetup}</option>
                <option value="adoption">🐾 {t.eventsApp.typeLabels.adoption}</option>
                <option value="competition">🏆 {t.eventsApp.typeLabels.competition}</option>
                <option value="training">🎓 {t.eventsApp.typeLabels.training}</option>
                <option value="expo">🎪 {t.eventsApp.typeLabels.expo}</option>
                <option value="charity">❤️ {t.eventsApp.typeLabels.charity}</option>
                <option value="other">📌 {t.eventsApp.typeLabels.other}</option>
              </select>
              <select name="audience" className={inputClass} style={inputStyle} defaultValue="all">
                <option value="all">{t.eventsApp.audienceLabels.all}</option>
                <option value="dogs">{t.eventsApp.audienceLabels.dogs}</option>
                <option value="cats">{t.eventsApp.audienceLabels.cats}</option>
                <option value="small_pets">{t.eventsApp.audienceLabels.small_pets}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input name="city" placeholder={t.eventsApp.create.cityPlaceholder} required className={inputClass} style={inputStyle} />
              <input name="location" placeholder={t.eventsApp.create.locationPlaceholder} className={inputClass} style={inputStyle} />
            </div>

            <div>
              <p className="mb-1 text-xs font-medium" style={{ color: "var(--muted)" }}>{t.eventsApp.create.startLabel}</p>
              <input name="starts_at" type="datetime-local" required className={`${inputClass} w-full`} style={inputStyle} />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium" style={{ color: "var(--muted)" }}>{t.eventsApp.create.endLabel}</p>
              <input name="ends_at" type="datetime-local" required className={`${inputClass} w-full`} style={inputStyle} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input name="max_participants" type="number" min="2" max="5000" placeholder={t.eventsApp.create.maxParticipantsPlaceholder} className={inputClass} style={inputStyle} />
              <input name="contact_phone" placeholder={t.eventsApp.create.contactPhonePlaceholder} className={inputClass} style={inputStyle} />
            </div>

            <ImageUpload name="photo_url" label={t.eventsApp.create.photoLabel} />

            <button className="min-h-11 self-start rounded-full bg-primary px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90">
              {t.eventsApp.create.submitButton}
            </button>
          </form>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
