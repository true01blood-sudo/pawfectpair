import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import BackLink from "@/components/BackLink";
import { createCircle } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Creează un cerc — PetCare",
};

export default async function CreeazaCercPage() {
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
          <BackLink href="/cercuri" label={t.circlesApp.create.backLabel} />
          <h1 className="text-2xl font-bold mb-1" style={{ color: "var(--foreground)" }}>
            {t.circlesApp.create.title}
          </h1>
          <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>
            {t.circlesApp.create.subtitle}
          </p>

          <form action={createCircle} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--muted)" }}>{t.circlesApp.create.nameLabel}</label>
              <input
                name="name"
                required
                minLength={3}
                maxLength={80}
                placeholder={t.circlesApp.create.namePlaceholder}
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--muted)" }}>{t.circlesApp.create.typeLabel}</label>
              <select
                name="type"
                defaultValue="club"
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              >
                <option value="club">{t.circlesApp.typeLabels.club}</option>
                <option value="rescue">{t.circlesApp.typeLabels.rescue}</option>
                <option value="events">{t.circlesApp.typeLabels.events}</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--muted)" }}>{t.circlesApp.create.speciesLabel}</label>
              <select
                name="species"
                defaultValue="general"
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              >
                <option value="general">{t.circlesApp.speciesFilter.general}</option>
                <option value="caine">{t.circlesApp.speciesFilter.dog}</option>
                <option value="pisica">{t.circlesApp.speciesFilter.cat}</option>
                <option value="altele">{t.circlesApp.speciesFilter.other}</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--muted)" }}>{t.circlesApp.create.cityLabel}</label>
              <input
                name="city"
                maxLength={60}
                placeholder={t.circlesApp.create.cityPlaceholder}
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "var(--muted)" }}>{t.circlesApp.create.descriptionLabel}</label>
              <textarea
                name="description"
                rows={3}
                maxLength={500}
                placeholder={t.circlesApp.create.descriptionPlaceholder}
                className="w-full rounded-xl border p-3 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              />
            </div>

            <button
              type="submit"
              className="min-h-11 self-start rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-dark transition-colors"
            >
              {t.circlesApp.create.submitButton}
            </button>
          </form>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
