import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Drepturile tale GDPR",
  description: "Drepturile tale privind datele personale pe Pet Care, conform GDPR.",
};

export default async function GdprPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale).legalApp.gdpr;

  const rights = [
    { title: t.right1Title, text: t.right1Text },
    { title: t.right2Title, text: t.right2Text },
    { title: t.right3Title, text: t.right3Text },
    { title: t.right4Title, text: t.right4Text },
    { title: t.right5Title, text: t.right5Text },
    { title: t.right6Title, text: t.right6Text },
    { title: t.right7Title, text: t.right7Text },
    { title: t.right8Title, text: t.right8Text },
  ];

  return (
    <>
      <h1>{t.heading}</h1>
      <p>
        {t.intro}
      </p>

      <div className="not-prose mt-6 grid gap-3 sm:grid-cols-2">
        {rights.map((r) => (
          <div
            key={r.title}
            className="rounded-xl border p-4"
            style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
          >
            <p className="font-semibold" style={{ color: "var(--foreground)" }}>{r.title}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{r.text}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-8">{t.exerciseHeading}</h2>
      <ul>
        <li>{t.exerciseItem1Before}<a href="/profil">{t.exerciseItem1LinkText}</a>{t.exerciseItem1After}</li>
        <li>{t.exerciseItem2}</li>
      </ul>

      <p
        className="mt-8 rounded-xl border border-dashed p-4 text-xs"
        style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}
      >
        {t.draftNote}
      </p>
    </>
  );
}
