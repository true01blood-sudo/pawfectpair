import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Termeni și condiții",
  description: "Termenii și condițiile de utilizare a platformei Pet Care.",
};

export default async function TermeniPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale).legalApp.termeni;

  return (
    <>
      <h1>{t.heading}</h1>
      <p className="text-sm text-muted">{t.lastUpdated}</p>

      <p>
        {t.intro}
      </p>

      <h2>{t.section1Heading}</h2>
      <p>
        {t.section1Text}
      </p>

      <h2>{t.section2Heading}</h2>
      <ul>
        <li>{t.section2Item1}</li>
        <li>{t.section2Item2}</li>
        <li>{t.section2Item3}</li>
      </ul>

      <h2>{t.section3Heading}</h2>
      <p>
        {t.section3Text}
      </p>

      <h2>{t.section4Heading}</h2>
      <p>
        {t.section4Text}
      </p>

      <h2>{t.section5Heading}</h2>
      <p>
        {t.section5Text}
      </p>

      <h2>{t.section6Heading}</h2>
      <p>
        {t.section6Text}
      </p>

      <h2>{t.section7Heading}</h2>
      <ul>
        <li>{t.section7Item1}</li>
        <li>{t.section7Item2}</li>
        <li>{t.section7Item3}</li>
      </ul>
      <p>
        {t.section7Text}
      </p>

      <h2>{t.section8Heading}</h2>
      <p>
        {t.section8Text}
      </p>

      <h2>{t.section9Heading}</h2>
      <p>
        {t.section9Text}
      </p>

      <h2>{t.section10Heading}</h2>
      <p>{t.section10Text}</p>

      <p className="mt-8 rounded-xl border border-dashed p-4 text-xs text-muted">
        {t.draftNote}
      </p>
    </>
  );
}
