import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { updateMarkup, updateAppVersion, importDemoProducts, importPetFoodFacts, addArticle } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

export default async function AdminSetariPage() {
  const { supabase } = await requireAdminModule("setari");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const { data: settings } = await supabase
    .from("app_settings")
    .select("markup_percent, min_app_version, update_message, ios_store_url, android_store_url")
    .eq("id", true)
    .single();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/admin", label: t.adminOpsApp.breadcrumb.admin }, { label: t.adminOpsApp.setari.breadcrumbLabel }]} />
      <h1 className="text-xl font-bold sm:text-2xl">{t.adminOpsApp.setari.title}</h1>

      <section className="mt-6 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="mb-3 font-semibold">{t.adminOpsApp.setari.markupHeading}</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.setari.markupDescription}{" "}
          <strong>{settings?.markup_percent ?? 15}%</strong>
        </p>
        <form action={updateMarkup} className="flex items-center gap-3">
          <input
            name="markup_percent"
            type="number"
            step="0.5"
            min="0"
            defaultValue={settings?.markup_percent ?? 15}
            className="min-h-11 w-32 rounded-xl border px-4"
            style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
          />
          <button className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white">
            {t.adminOpsApp.setari.saveButton}
          </button>
        </form>
      </section>

      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="mb-3 font-semibold">{t.adminOpsApp.setari.versionHeading}</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.setari.versionDescription}
        </p>
        <form action={updateAppVersion} className="flex flex-col gap-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
              {t.adminOpsApp.setari.versionLabel}
            </label>
            <input
              name="min_app_version"
              placeholder={t.adminOpsApp.setari.versionPlaceholder}
              defaultValue={settings?.min_app_version ?? ""}
              className="min-h-11 w-full rounded-xl border px-4 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.setari.messageLabel}</label>
            <textarea
              name="update_message"
              rows={2}
              placeholder={t.adminOpsApp.setari.messagePlaceholder}
              defaultValue={settings?.update_message ?? ""}
              className="w-full rounded-xl border p-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.setari.androidLinkLabel}</label>
              <input
                name="android_store_url"
                placeholder="https://play.google.com/store/apps/details?id=app.pawfectpair.mobile"
                defaultValue={settings?.android_store_url ?? ""}
                className="min-h-11 w-full rounded-xl border px-4 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.adminOpsApp.setari.iosLinkLabel}</label>
              <input
                name="ios_store_url"
                placeholder="https://apps.apple.com/..."
                defaultValue={settings?.ios_store_url ?? ""}
                className="min-h-11 w-full rounded-xl border px-4 text-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
              />
            </div>
          </div>
          <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
            {t.adminOpsApp.setari.saveButton}
          </button>
        </form>
      </section>

      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="mb-2 font-semibold">{t.adminOpsApp.setari.demoImportHeading}</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.setari.demoImportDescription}
        </p>
        <form action={importDemoProducts}>
          <button className="min-h-11 rounded-full border px-5 text-sm font-semibold"
            style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}>
            {t.adminOpsApp.setari.demoImportButton}
          </button>
        </form>
      </section>

      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="mb-2 font-semibold">{t.adminOpsApp.setari.realImportHeading}</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>
          {t.adminOpsApp.setari.realImportDescription}
        </p>
        <form action={importPetFoodFacts} className="flex flex-wrap items-center gap-3">
          <select name="category" className="min-h-11 rounded-xl border px-4 text-sm"
            style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}>
            <option value="dog-food">{t.adminOpsApp.setari.realImportCategories.dogFood}</option>
            <option value="cat-food">{t.adminOpsApp.setari.realImportCategories.catFood}</option>
            <option value="dog-treats">{t.adminOpsApp.setari.realImportCategories.dogTreats}</option>
          </select>
          <button className="min-h-11 rounded-full border px-5 text-sm font-semibold"
            style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}>
            {t.adminOpsApp.setari.realImportButton}
          </button>
        </form>
      </section>

      <section className="mt-4 rounded-2xl border p-4 sm:p-6" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
        <h2 className="mb-3 font-semibold">{t.adminOpsApp.setari.articleHeading}</h2>
        <form action={addArticle} className="flex flex-col gap-3">
          <input name="title" placeholder={t.adminOpsApp.setari.titlePlaceholder} required
            className="min-h-11 rounded-xl border px-4 text-sm"
            style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }} />
          <div className="grid grid-cols-2 gap-3">
            <select name="species" className="min-h-11 rounded-xl border px-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}>
              <option value="general">{t.adminOpsApp.setari.speciesOptions.general}</option>
              <option value="caine">{t.adminOpsApp.setari.speciesOptions.dog}</option>
              <option value="pisica">{t.adminOpsApp.setari.speciesOptions.cat}</option>
              <option value="altele">{t.adminOpsApp.setari.speciesOptions.other}</option>
            </select>
            <input name="category" placeholder={t.adminOpsApp.setari.categoryPlaceholder}
              className="min-h-11 rounded-xl border px-3 text-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }} />
          </div>
          <textarea name="body" placeholder={t.adminOpsApp.setari.bodyPlaceholder} rows={4} required
            className="rounded-xl border p-3 text-sm"
            style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }} />
          <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
            {t.adminOpsApp.setari.publishButton}
          </button>
        </form>
      </section>
    </main>
  );
}
