import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { getT, type Locale } from "@/lib/i18n";
import { toggleTrainerVerified, deleteTrainer, updateTrainingPlanActive, deleteTrainingPlan } from "../actions";

export default async function AdminAntrenamentPage() {
  const { supabase } = await requireAdminModule("antrenament");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const [{ data: trainers }, { data: plans }] = await Promise.all([
    supabase
      .from("trainers")
      .select("id, display_name, city, rating, session_count, is_verified, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("training_plans")
      .select("id, title, level, species, price_cents, currency, is_active, created_at, trainers(display_name)")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: t.adminCoreApp.common.breadcrumbHome }, { href: "/profil", label: t.adminCoreApp.common.breadcrumbProfile }, { href: "/admin", label: t.adminCoreApp.common.breadcrumbPanel }, { label: t.adminCoreApp.antrenament.breadcrumbCurrent }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
        {t.adminCoreApp.antrenament.title}
      </h1>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
          {t.adminCoreApp.antrenament.trainersHeading} ({trainers?.length ?? 0})
        </h2>
        {trainers && trainers.length > 0 ? (
          <div className="flex flex-col gap-2">
            {trainers.map((tr) => (
              <div
                key={tr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
              >
                <div className="min-w-0">
                  <p className="font-medium" style={{ color: "var(--foreground)" }}>
                    {tr.display_name} {tr.is_verified && <span title={t.adminCoreApp.antrenament.verifiedTitle}>✅</span>}
                  </p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {tr.city ?? t.adminCoreApp.common.unspecifiedCity} · ★ {tr.rating} ({tr.session_count} {t.adminCoreApp.antrenament.sessionsWord}) · {new Date(tr.created_at).toLocaleDateString(t.adminCoreApp.common.dateLocale)}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <form action={toggleTrainerVerified.bind(null, tr.id, !tr.is_verified)}>
                    <button className="min-h-8 rounded-full border px-3 text-xs hover:border-green-400 hover:text-green-600" style={{ borderColor: "var(--card-border)" }}>
                      {tr.is_verified ? t.adminCoreApp.antrenament.unverifyBtn : t.adminCoreApp.antrenament.verifyBtn}
                    </button>
                  </form>
                  <form action={deleteTrainer.bind(null, tr.id)}>
                    <button className="text-xs text-red-500 hover:underline">{t.adminCoreApp.common.delete}</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.adminCoreApp.antrenament.noTrainers}</p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
          {t.adminCoreApp.antrenament.plansHeading} ({plans?.length ?? 0})
        </h2>
        {plans && plans.length > 0 ? (
          <div className="flex flex-col gap-2">
            {plans.map((p) => {
              const trainer = p.trainers as unknown as { display_name: string } | null;
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate" style={{ color: "var(--foreground)" }}>{p.title}</p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {trainer?.display_name ?? "?"} · {p.level} · {p.species} · {(p.price_cents / 100).toFixed(0)} {p.currency}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold" style={{ color: p.is_active ? "#16a34a" : "#6b7280" }}>
                      {p.is_active ? t.adminCoreApp.antrenament.statusActive : t.adminCoreApp.antrenament.statusInactive}
                    </span>
                    <form action={updateTrainingPlanActive.bind(null, p.id, !p.is_active)}>
                      <button className="min-h-8 rounded-full border px-3 text-xs hover:border-green-400 hover:text-green-600" style={{ borderColor: "var(--card-border)" }}>
                        {p.is_active ? t.adminCoreApp.antrenament.deactivateBtn : t.adminCoreApp.common.activate}
                      </button>
                    </form>
                    <form action={deleteTrainingPlan.bind(null, p.id)}>
                      <button className="text-xs text-red-500 hover:underline">{t.adminCoreApp.common.delete}</button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.adminCoreApp.antrenament.noPlans}</p>
        )}
      </section>
    </main>
  );
}
