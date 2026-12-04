import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import BackLink from "@/components/BackLink";
import { addPolicy } from "../actions";

export default async function AdaugaPolitaPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const POLICY_TYPES = [
    { value: "accident", label: t.insuranceApp.policyTypes.accident },
    { value: "illness", label: t.insuranceApp.policyTypes.illness },
    { value: "comprehensive", label: t.insuranceApp.policyTypes.comprehensive },
    { value: "liability", label: t.insuranceApp.policyTypes.liability },
  ];

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: pets } = await supabase.from("pets").select("id, name").eq("owner_id", user.id);

  const inputStyle = {
    borderColor: "var(--card-border)",
    color: "var(--foreground)",
    background: "var(--card-bg)",
  };

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
          <BackLink href="/asigurare" label={t.insuranceApp.backLabel} />
          <h1 className="text-xl font-bold sm:text-2xl mt-2" style={{ color: "var(--foreground)" }}>
            {t.insuranceApp.addTitle}
          </h1>

          <form action={addPolicy} className="mt-6 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                {t.insuranceApp.providerLabel} <span className="text-red-500">*</span>
              </label>
              <input
                name="provider"
                required
                placeholder={t.insuranceApp.providerPlaceholder}
                className="w-full min-h-11 rounded-xl border px-4 text-sm"
                style={inputStyle}
              />
            </div>

            {pets && pets.length > 0 && (
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.insuranceApp.petLabel}
                </label>
                <select name="pet_id" className="w-full min-h-11 rounded-xl border px-4 text-sm" style={inputStyle}>
                  <option value="">{t.insuranceApp.selectPlaceholder}</option>
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.insuranceApp.typeLabel}
                </label>
                <select name="policy_type" defaultValue="comprehensive" className="w-full min-h-11 rounded-xl border px-4 text-sm" style={inputStyle}>
                  {POLICY_TYPES.map((pt) => (
                    <option key={pt.value} value={pt.value}>{pt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.insuranceApp.numberLabel}
                </label>
                <input name="policy_number" className="w-full min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                {t.insuranceApp.premiumLabel}
              </label>
              <input
                name="premium"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                className="w-full min-h-11 rounded-xl border px-4 text-sm"
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.insuranceApp.startLabel} <span className="text-red-500">*</span>
                </label>
                <input name="start_date" type="date" required className="w-full min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.insuranceApp.endLabel} <span className="text-red-500">*</span>
                </label>
                <input name="end_date" type="date" required className="w-full min-h-11 rounded-xl border px-4 text-sm" style={inputStyle} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                {t.insuranceApp.notesLabel}
              </label>
              <textarea
                name="notes"
                rows={3}
                placeholder={t.insuranceApp.notesPlaceholder}
                className="w-full rounded-xl border p-4 text-sm resize-none"
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              className="self-start rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: "var(--primary)" }}
            >
              {t.insuranceApp.saveButton}
            </button>
          </form>
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
