"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

export default function AdaugaInregistrarePage({ params }: { params: { petId: string } }) {
  const router = useRouter();
  const locale = useLocale();
  const t = getT(locale);
  const TYPES = [
    { value: "vaccination", label: t.healthApp.addRecordTypes.vaccination },
    { value: "treatment", label: t.healthApp.addRecordTypes.treatment },
    { value: "checkup", label: t.healthApp.addRecordTypes.checkup },
    { value: "surgery", label: t.healthApp.addRecordTypes.surgery },
    { value: "allergy", label: t.healthApp.addRecordTypes.allergy },
    { value: "other", label: t.healthApp.addRecordTypes.other },
  ];
  const [type, setType] = useState("vaccination");
  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState(new Date().toISOString().split("T")[0]);
  const [nextDueDate, setNextDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError(t.healthApp.errorTitleRequired); return; }
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    const { error: err } = await supabase.from("medical_records").insert({
      pet_id: params.petId,
      created_by: user.id,
      type,
      title: title.trim(),
      record_date: recordDate,
      next_due_date: nextDueDate || null,
      notes: notes.trim() || null,
    });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    router.push(`/sanatate/${params.petId}`);
    router.refresh();
  }

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6 sm:px-6 pb-24 md:pb-10">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link
          href={`/sanatate/${params.petId}`}
          className="text-sm font-medium hover:underline"
          style={{ color: "var(--muted)" }}
        >
          {t.healthApp.backLabel}
        </Link>
        <h1 className="text-xl font-bold" style={{ color: "var(--foreground)" }}>
          {t.healthApp.addRecordHeading}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Tip */}
        <div>
          <label className="block text-xs font-bold mb-2 uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            {t.healthApp.recordTypeLabel}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className="rounded-xl border p-3 text-xs font-medium text-center transition-colors"
                style={{
                  background: type === t.value ? "color-mix(in srgb, var(--primary) 12%, transparent)" : "var(--card-bg)",
                  borderColor: type === t.value ? "var(--primary)" : "var(--card-border)",
                  color: type === t.value ? "var(--primary)" : "var(--foreground)",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Titlu */}
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            {t.healthApp.titleRequiredLabel}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === "vaccination" ? t.healthApp.titlePlaceholderVaccination : t.healthApp.titlePlaceholderOther}
            className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-primary transition-colors"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
              color: "var(--foreground)",
            }}
            required
          />
        </div>

        {/* Data */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-widest" style={{ color: "var(--muted)" }}>
              {t.healthApp.recordDateRequiredLabel}
            </label>
            <input
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-primary transition-colors"
              style={{
                background: "var(--card-bg)",
                borderColor: "var(--card-border)",
                color: "var(--foreground)",
              }}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-widest" style={{ color: "var(--muted)" }}>
              {t.healthApp.repeatDueLabel}
            </label>
            <input
              type="date"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-primary transition-colors"
              style={{
                background: "var(--card-bg)",
                borderColor: "var(--card-border)",
                color: "var(--foreground)",
              }}
            />
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            {t.healthApp.notesLabel}
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder={t.healthApp.notesPlaceholderDetailed}
            className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-primary transition-colors resize-none"
            style={{
              background: "var(--card-bg)",
              borderColor: "var(--card-border)",
              color: "var(--foreground)",
            }}
          />
        </div>

        {error && (
          <p className="rounded-xl border px-4 py-3 text-sm" style={{ background: "#fef2f2", borderColor: "#fca5a5", color: "#dc2626" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary py-3.5 text-sm font-bold text-white hover:bg-primary-dark transition-colors disabled:opacity-60"
        >
          {loading ? t.healthApp.savingLabel : t.healthApp.saveRecordBtn}
        </button>
      </form>
    </main>
  );
}
