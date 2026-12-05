"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

export default function ShareButton() {
  const [copied, setCopied] = useState(false);
  const locale = useLocale();
  const t = getT(locale);

  async function share() {
    const url = "https://pawfectpair.app";
    const text = t.shareButtonApp.shareText;

    if (navigator.share) {
      try {
        await navigator.share({ title: "Pet Care", text, url });
      } catch {
        // user cancelled share sheet — nothing to do
      }
      return;
    }

    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={share}
      className="flex min-h-11 items-center justify-center rounded-full border px-5 text-sm font-semibold"
    >
      {copied ? t.shareButtonApp.linkCopied : t.shareButtonApp.shareWithFriend}
    </button>
  );
}
