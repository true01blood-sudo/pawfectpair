/**
 * Cod QR de plată pentru transfer bancar (standard EPC069-12 / SEPA Credit
 * Transfer — "QR de plată", recunoscut de majoritatea aplicațiilor bancare
 * din UE: BT, BCR, ING, Revolut etc.). Codul QR încapsulează IBAN-ul și
 * numele beneficiarului direct în payload — nu le afișăm niciodată ca text
 * pe pagină (decizie produs), userul doar scanează cu aplicația băncii.
 */
import QRCode from "qrcode";

export interface BankTransferDetails {
  iban: string;
  bankName?: string;
  accountHolder: string;
  swift?: string;
}

function buildEpcPayload(details: BankTransferDetails, amountEur: number, referenceCode: string): string {
  const lines = [
    "BCD",
    "002",
    "1",
    "SCT",
    details.swift ?? "",
    details.accountHolder.slice(0, 70),
    details.iban.replace(/\s/g, ""),
    `EUR${amountEur.toFixed(2)}`,
    "",
    "",
    `Pet Care ${referenceCode}`,
  ];
  return lines.join("\n");
}

/** Returnează un data: URL (PNG base64) gata de afișat într-un <img>. */
export async function generateBankTransferQr(
  details: BankTransferDetails,
  amountEur: number,
  referenceCode: string
): Promise<string> {
  const payload = buildEpcPayload(details, amountEur, referenceCode);
  return QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 1, width: 280 });
}
