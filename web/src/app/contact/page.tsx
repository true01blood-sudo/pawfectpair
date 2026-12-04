import type { Metadata } from "next";
import { cookies } from "next/headers";
import BottomNav from "@/components/BottomNav";
import AppShell from "@/components/AppShell";
import { getT, type Locale } from "@/lib/i18n";
import { sendContactMessage } from "./actions";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contactează echipa Pet Care. Suntem aici să te ajutăm.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const { sent } = await searchParams;
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  return (
    <>
    <AppShell>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 pb-24 md:pb-8">
          <h1 className="text-2xl font-bold mb-1" style={{ color: "var(--foreground)" }}>{t.contactApp.heading}</h1>
          <p className="text-sm mb-8" style={{ color: "var(--muted)" }}>
            {t.contactApp.subtitle}
          </p>

          {/* Info cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-8">
            {[
              { icon: "✉️", label: t.contactApp.infoEmailLabel, value: t.contactApp.infoEmailValue },
              { icon: "💬", label: t.contactApp.infoResponseLabel, value: t.contactApp.infoResponseValue },
              { icon: "🛡️", label: t.contactApp.infoSupportLabel, value: t.contactApp.infoSupportValue },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-2xl border p-4 text-center"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
              >
                <p className="text-2xl mb-1">{c.icon}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">{c.label}</p>
                <p className="text-sm mt-0.5" style={{ color: "var(--foreground)" }}>{c.value}</p>
              </div>
            ))}
          </div>

          {sent === "1" ? (
            <div
              className="rounded-2xl border p-8 text-center"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <p className="text-3xl mb-3">✅</p>
              <p className="font-semibold text-lg" style={{ color: "var(--foreground)" }}>{t.contactApp.sentTitle}</p>
              <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>
                {t.contactApp.sentMessage}
              </p>
              <a
                href="/contact"
                className="inline-block mt-4 rounded-full px-5 py-2 text-sm font-semibold text-white"
                style={{ background: "var(--primary)" }}
              >
                {t.contactApp.sendAnotherButton}
              </a>
            </div>
          ) : (
            <form
              action={sendContactMessage}
              className="rounded-2xl border p-6 flex flex-col gap-4"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <h2 className="font-semibold" style={{ color: "var(--foreground)" }}>{t.contactApp.formHeading}</h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                    {t.contactApp.nameLabel} <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder={t.contactApp.namePlaceholder}
                    className="w-full rounded-xl border px-3 py-2.5 text-sm bg-transparent"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                    {t.contactApp.emailLabel} <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="email"
                    placeholder={t.contactApp.emailPlaceholder}
                    className="w-full rounded-xl border px-3 py-2.5 text-sm bg-transparent"
                    style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>{t.contactApp.subjectLabel}</label>
                <input
                  name="subject"
                  maxLength={200}
                  placeholder={t.contactApp.subjectPlaceholder}
                  className="w-full rounded-xl border px-3 py-2.5 text-sm bg-transparent"
                  style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.contactApp.messageLabel} <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  required
                  rows={5}
                  maxLength={2000}
                  placeholder={t.contactApp.messagePlaceholder}
                  className="w-full rounded-xl border px-3 py-2.5 text-sm bg-transparent resize-none"
                  style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
                />
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{t.contactApp.messageHint}</p>
              </div>

              <button
                type="submit"
                className="self-start rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ background: "var(--primary)" }}
              >
                {t.contactApp.submitButton}
              </button>
            </form>
          )}
      </main>
    </AppShell>
    <BottomNav />
    </>
  );
}
