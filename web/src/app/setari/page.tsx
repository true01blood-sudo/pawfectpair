import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import { updateProfile, updatePassword } from "@/app/profil/actions";
import TwoFactorSection from "@/components/TwoFactorSection";
import type { Metadata } from "next";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Setări cont" };

export default async function SetariPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  const fullName = profile?.full_name ?? user.user_metadata?.full_name ?? "";

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 pb-24 md:pb-8">
          <h1 className="text-xl font-bold mb-1" style={{ color: "var(--foreground)" }}>{t.settingsApp.heading}</h1>
          <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>{t.settingsApp.subtitle}</p>

          {/* Profile info */}
          <section className="rounded-2xl border p-5 mb-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
            <h2 className="font-semibold mb-4" style={{ color: "var(--foreground)" }}>{t.settingsApp.profileInfoHeading}</h2>
            <form action={updateProfile} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.settingsApp.fullNameLabel}</label>
                <input
                  name="full_name"
                  defaultValue={fullName}
                  maxLength={80}
                  className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                  style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                />
              </div>
              <button
                type="submit"
                className="self-start rounded-full px-5 py-2 text-sm font-semibold text-white"
                style={{ background: "var(--primary)" }}
              >
                {t.settingsApp.saveButton}
              </button>
            </form>
          </section>

          {/* Email (read-only) */}
          <section className="rounded-2xl border p-5 mb-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
            <h2 className="font-semibold mb-3" style={{ color: "var(--foreground)" }}>{t.settingsApp.emailHeading}</h2>
            <p className="text-sm" style={{ color: "var(--muted)" }}>{user.email}</p>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{t.settingsApp.emailCannotBeChanged}</p>
          </section>

          {/* Password change */}
          <section className="rounded-2xl border p-5 mb-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
            <h2 className="font-semibold mb-4" style={{ color: "var(--foreground)" }}>{t.settingsApp.changePasswordHeading}</h2>
            <form action={updatePassword} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.settingsApp.newPasswordLabel}</label>
                <input
                  type="password"
                  name="password"
                  minLength={8}
                  placeholder={t.settingsApp.minChars8Placeholder}
                  className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                  style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.settingsApp.confirmNewPasswordLabel}</label>
                <input
                  type="password"
                  name="password_confirm"
                  placeholder={t.settingsApp.repeatPasswordPlaceholder}
                  className="w-full rounded-xl border px-3 py-2 text-sm bg-transparent"
                  style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                />
              </div>
              <button
                type="submit"
                className="self-start rounded-full px-5 py-2 text-sm font-semibold text-white"
                style={{ background: "var(--primary)" }}
              >
                {t.settingsApp.updatePasswordButton}
              </button>
            </form>
          </section>

          <TwoFactorSection />

          {/* Notifications */}
          <section className="rounded-2xl border p-5 mb-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
            <h2 className="font-semibold mb-3" style={{ color: "var(--foreground)" }}>{t.settingsApp.notificationsHeading}</h2>
            <div className="flex flex-col gap-3">
              {[
                { label: t.settingsApp.emailNotifLabel, desc: t.settingsApp.emailNotifDesc },
                { label: t.settingsApp.appointmentRemindersLabel, desc: t.settingsApp.appointmentRemindersDesc },
                { label: t.settingsApp.communityUpdatesLabel, desc: t.settingsApp.communityUpdatesDesc },
              ].map((n) => (
                <label key={n.label} className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{n.label}</p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>{n.desc}</p>
                  </div>
                  <div className="relative">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-10 h-6 rounded-full bg-card-border peer-checked:bg-primary transition-colors" />
                    <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Danger zone */}
          <section className="rounded-2xl border border-red-200 p-5" style={{ background: "var(--card-bg)" }}>
            <h2 className="font-semibold mb-3 text-red-500">{t.settingsApp.dangerZoneHeading}</h2>
            <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>
              {t.settingsApp.deleteAccountWarning}
            </p>
            <button
              type="button"
              className="rounded-full border border-red-400 px-5 py-2 text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors"
            >
              {t.settingsApp.deleteAccountButton}
            </button>
          </section>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
