import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Politica de confidențialitate",
  description: "Cum colectează și folosește Pet Care datele tale personale.",
};

export default async function ConfidentialitatePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale).legalApp.confidentialitate;

  return (
    <>
      <h1>{t.heading}</h1>
      <p className="text-sm text-muted">{t.lastUpdated}</p>

      <p>
        {t.intro}
      </p>

      <h2>{t.section1Heading}</h2>
      <p>{t.section1Text}</p>

      <h2>{t.section2Heading}</h2>
      <ul>
        <li><strong>{t.dataAccountLabel}</strong> {t.dataAccountText}</li>
        <li><strong>{t.dataPetsLabel}</strong> {t.dataPetsText}</li>
        <li><strong>{t.dataAdoptionsLabel}</strong> {t.dataAdoptionsText}</li>
        <li><strong>{t.dataAppointmentsLabel}</strong> {t.dataAppointmentsText}</li>
        <li><strong>{t.dataMarketplaceLabel}</strong> {t.dataMarketplaceText}</li>
        <li><strong>{t.dataSocialLoginLabel}</strong> {t.dataSocialLoginText}</li>
        <li><strong>{t.dataTechnicalLabel}</strong> {t.dataTechnicalText}</li>
      </ul>

      <h2>{t.section3Heading}</h2>
      <ul>
        <li><strong>{t.legalBasisContractLabel}</strong> {t.legalBasisContractText}</li>
        <li><strong>{t.legalBasisInterestLabel}</strong> {t.legalBasisInterestText}</li>
        <li><strong>{t.legalBasisConsentLabel}</strong> {t.legalBasisConsentText}</li>
      </ul>

      <h2>{t.section4Heading}</h2>
      <p>
        {t.section4Text}
      </p>

      <h2>{t.section5Heading}</h2>
      <p>
        {t.section5Text}
      </p>

      <h2>{t.section6Heading}</h2>
      <p>{t.section6TextBefore}<a href="/legal/gdpr">{t.section6LinkText}</a>{t.section6TextAfter}</p>

      <h2>{t.section7Heading}</h2>
      <p>
        {t.section7Text}
      </p>

      <h2>{t.section8Heading}</h2>
      <p>
        {t.section8Text}
      </p>

      <h2>{t.section9Heading}</h2>
      <p>{t.section9Text}</p>

      <p className="mt-8 rounded-xl border border-dashed p-4 text-xs text-muted">
        {t.draftNote}
      </p>
    </>
  );
}
