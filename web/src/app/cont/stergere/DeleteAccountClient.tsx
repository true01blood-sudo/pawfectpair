"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";
import { deleteAccount } from "./actions";

export default function DeleteAccountClient() {
  const locale = useLocale();
  const t = getT(locale);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12">
      <div
        className="rounded-2xl border p-8"
        style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
      >
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--foreground)" }}>
            {t.accountApp.heading}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            {t.accountApp.warning}
          </p>
        </div>

        <div
          className="rounded-xl border p-4 mb-6 text-sm"
          style={{
            background: "color-mix(in srgb, #ef4444 6%, transparent)",
            borderColor: "color-mix(in srgb, #ef4444 25%, transparent)",
            color: "#b91c1c",
          }}
        >
          <p className="font-semibold mb-1">{t.accountApp.whatWillBeDeletedLabel}</p>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            <li>{t.accountApp.deleteItemProfile}</li>
            <li>{t.accountApp.deleteItemPets}</li>
            <li>{t.accountApp.deleteItemMedicalRecords}</li>
            <li>{t.accountApp.deleteItemWeightHistory}</li>
            <li>{t.accountApp.deleteItemInsurance}</li>
          </ul>
        </div>

        {!confirmed ? (
          <div>
            <label className="flex items-start gap-3 cursor-pointer mb-6">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded"
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span className="text-sm" style={{ color: "var(--foreground)" }}>
                {t.accountApp.confirmCheckboxLabel}
              </span>
            </label>
            <button
              disabled
              className="w-full rounded-full py-3 text-sm font-semibold opacity-40 cursor-not-allowed"
              style={{ background: "#ef4444", color: "#fff" }}
            >
              {t.accountApp.confirmButton}
            </button>
          </div>
        ) : (
          <form
            action={async () => {
              setPending(true);
              await deleteAccount();
            }}
          >
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-full py-3 text-sm font-semibold transition-colors"
              style={{ background: "#ef4444", color: "#fff", opacity: pending ? 0.7 : 1 }}
            >
              {pending ? t.accountApp.deletingButton : t.accountApp.confirmButton}
            </button>
          </form>
        )}

        <a
          href="/profil"
          className="mt-4 block text-center text-sm hover:underline"
          style={{ color: "var(--muted)" }}
        >
          {t.accountApp.cancelLink}
        </a>
      </div>
    </div>
  );
}
