import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import PageBanner from "@/components/PageBanner";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Suport",
  description: "Ai o întrebare sau o problemă? Suntem aici să te ajutăm.",
};

export default async function SuportPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const faqs = [
    { q: t.supportApp.faq1Q, a: t.supportApp.faq1A },
    { q: t.supportApp.faq2Q, a: t.supportApp.faq2A },
    { q: t.supportApp.faq3Q, a: t.supportApp.faq3A },
    { q: t.supportApp.faq4Q, a: t.supportApp.faq4A },
  ];

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 lg:px-8 pb-24 md:pb-8">
          <PageBanner src="/images/pexels-suport.jpg" alt={t.supportApp.bannerAlt} title={t.supportApp.bannerTitle} />
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.supportApp.subtitle}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href="mailto:contact@pawfectpair.app"
              className="card-hover flex min-h-11 flex-col items-center gap-2 rounded-2xl border p-6 text-center shadow-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">✉️</span>
              <span className="font-semibold" style={{ color: "var(--foreground)" }}>{t.supportApp.emailCardTitle}</span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>{t.supportApp.emailCardValue}</span>
            </a>
            <Link
              href="/forum"
              className="card-hover flex min-h-11 flex-col items-center gap-2 rounded-2xl border p-6 text-center shadow-sm"
              style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">💬</span>
              <span className="font-semibold" style={{ color: "var(--foreground)" }}>{t.supportApp.communityCardTitle}</span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>{t.supportApp.communityCardValue}</span>
            </Link>
          </div>

          <section className="mt-10">
            <h2 className="mb-3 font-semibold" style={{ color: "var(--foreground)" }}>{t.supportApp.faqHeading}</h2>
            <div className="flex flex-col gap-2">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="rounded-xl border p-4 open:shadow-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <summary className="cursor-pointer text-sm font-medium" style={{ color: "var(--foreground)" }}>{f.q}</summary>
                  <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
