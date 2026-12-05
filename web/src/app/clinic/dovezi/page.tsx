import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import ImageUpload from "@/components/ImageUpload";
import { addClinicDocument } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

const STATUS_COLORS: Record<string, string> = {
  pending: "#d97706",
  approved: "#16a34a",
  rejected: "#ef4444",
};

export default async function ClinicDoveziPage() {
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const STATUS_LABELS: Record<string, string> = {
    pending: t.clinicApp.documentStatus.pending,
    approved: t.clinicApp.documentStatus.approved,
    rejected: t.clinicApp.documentStatus.rejected,
  };

  const { data: vet } = await supabase
    .from("vets")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!vet) redirect("/veterinari/adauga");

  const { data: documents } = await supabase
    .from("clinic_documents")
    .select("id, title, file_url, status, created_at")
    .eq("vet_id", vet.id)
    .order("created_at", { ascending: false });

  const inputStyle = {
    borderColor: "var(--card-border)",
    color: "var(--foreground)",
    background: "var(--card-bg)",
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>{t.clinicApp.dovezi.title}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t.clinicApp.dovezi.subtitle}
        </p>
      </div>

      <section className="mb-8">
        {documents && documents.length > 0 ? (
          <div className="flex flex-col gap-3">
            {documents.map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 rounded-2xl border p-3"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.file_url} alt={d.title} className="h-14 w-14 rounded-xl object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: "var(--foreground)" }}>{d.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                    {t.clinicApp.dovezi.uploadedPrefix} {new Date(d.created_at).toLocaleDateString("ro-RO")}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  style={{
                    background: `color-mix(in srgb, ${STATUS_COLORS[d.status]} 14%, transparent)`,
                    color: STATUS_COLORS[d.status],
                  }}
                >
                  {STATUS_LABELS[d.status] ?? d.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p
            className="rounded-2xl border border-dashed p-8 text-center text-sm"
            style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}
          >
            {t.clinicApp.dovezi.emptyState}
          </p>
        )}
      </section>

      <section
        className="rounded-2xl border p-5"
        style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
      >
        <h2 className="font-semibold mb-3" style={{ color: "var(--foreground)" }}>{t.clinicApp.dovezi.uploadHeading}</h2>
        <form action={addClinicDocument} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
              {t.clinicApp.dovezi.labelTitle} <span className="text-red-500">*</span>
            </label>
            <input
              name="title"
              required
              placeholder={t.clinicApp.dovezi.titlePlaceholder}
              className="w-full min-h-11 rounded-xl border px-4 text-sm"
              style={inputStyle}
            />
          </div>
          <ImageUpload name="file_url" label={t.clinicApp.dovezi.imageUploadLabel} />
          <button
            type="submit"
            className="self-start rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: "var(--primary)" }}
          >
            {t.clinicApp.dovezi.submitCta}
          </button>
        </form>
        <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
          {t.clinicApp.dovezi.pendingNotice}
        </p>
      </section>
    </main>
  );
}
