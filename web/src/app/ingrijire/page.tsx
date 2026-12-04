import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import { getT, type Locale, type Translations } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Îngrijire — PetCare",
  description: "Servicii de îngrijire, grooming, antrenament și planificator pentru animalele tale.",
};

const CARE_MODULE_META = [
  { emoji: "✂️", href: "/programari?tip=grooming", color: "#8b5cf6" },
  { emoji: "🏋️", href: "/antrenament", color: "#16a34a" },
  { emoji: "🍽️", href: "/planificator", color: "#ea580c" },
  { emoji: "🛁", href: "/educatie?categorie=baie", color: "#0284c7" },
  { emoji: "🦷", href: "/educatie?categorie=dental", color: "#d97706" },
  { emoji: "📋", href: "/planificator", color: "#0891b2" },
];

const CATEGORY_EMOJI: Record<string, string> = {
  feeding: "🍽️",
  walk: "🐕",
  grooming: "✂️",
  medication: "💊",
  other: "📋",
};

function formatDueDate(dueAt: string, t: Translations): { label: string; overdue: boolean } {
  const due = new Date(dueAt);
  const now = new Date();
  const diffDays = Math.round((due.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays < 0) {
    if (diffDays === -1) return { label: t.careApp.dueYesterday, overdue: true };
    const label = [t.careApp.dueDaysAgoPrefix, String(Math.abs(diffDays)), t.careApp.dueDaysAgoSuffix].filter(Boolean).join(" ");
    return { label, overdue: true };
  }
  if (diffDays === 0) return { label: t.careApp.dueToday, overdue: false };
  if (diffDays === 1) return { label: t.careApp.dueTomorrow, overdue: false };
  const label = [t.careApp.dueInDaysPrefix, String(diffDays), t.careApp.dueInDaysSuffix].filter(Boolean).join(" ");
  return { label, overdue: false };
}

export default async function IngrijirePage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const CARE_MODULES = CARE_MODULE_META.map((meta, i) => ({
    ...meta,
    title: t.careApp.modules[i].title,
    desc: t.careApp.modules[i].desc,
  }));
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: upcomingTasks } = await supabase
    .from("planner_tasks")
    .select("id, title, category, due_at, pets(name)")
    .eq("owner_id", user.id)
    .eq("done", false)
    .order("due_at", { ascending: true })
    .limit(4);

  return (
    <>
    <AppShell>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            {t.careApp.heading}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.careApp.subtitle}
          </p>
        </div>

        {/* Upcoming care reminders */}
        <div
          className="mb-6 rounded-2xl border p-4"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "var(--muted)" }}>
            {t.careApp.scheduledLabel}
          </p>
          {upcomingTasks && upcomingTasks.length > 0 ? (
            <div className="flex flex-col gap-2">
              {upcomingTasks.map((task) => {
                const pet = task.pets as unknown as { name: string } | null;
                const { label, overdue } = formatDueDate(task.due_at, t);
                return (
                  <div key={task.id} className="flex items-center gap-3">
                    <span className="text-xl">{CATEGORY_EMOJI[task.category] ?? "📋"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "var(--foreground)" }}>
                        {task.title}{pet ? ` — ${pet.name}` : ""}
                      </p>
                    </div>
                    <span
                      className="text-xs rounded-full px-2.5 py-1 font-medium shrink-0"
                      style={{
                        background: overdue ? "color-mix(in srgb, #ef4444 12%, transparent)" : "color-mix(in srgb, var(--primary) 10%, transparent)",
                        color: overdue ? "#ef4444" : "var(--primary)",
                      }}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              {t.careApp.noScheduledTasks}
            </p>
          )}
          <Link
            href="/planificator"
            className="mt-3 block text-center text-xs font-medium"
            style={{ color: "var(--primary)" }}
          >
            {t.careApp.viewFullPlannerCta}
          </Link>
        </div>

        {/* Care modules grid */}
        <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "var(--muted)" }}>
          {t.careApp.careModulesLabel}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CARE_MODULES.map((mod) => (
            <Link
              key={mod.title}
              href={mod.href}
              className="flex items-start gap-3 rounded-2xl border p-4 transition-all hover:shadow-md hover:-translate-y-0.5"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
                style={{ background: `color-mix(in srgb, ${mod.color} 12%, transparent)` }}
              >
                {mod.emoji}
              </div>
              <div>
                <p className="font-bold text-sm" style={{ color: "var(--foreground)" }}>
                  {mod.title}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                  {mod.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick link to trainers */}
        <div
          className="mt-6 rounded-2xl border p-5 flex items-center gap-4"
          style={{
            background: "color-mix(in srgb, var(--primary) 5%, transparent)",
            borderColor: "color-mix(in srgb, var(--primary) 20%, transparent)",
          }}
        >
          <span className="text-3xl shrink-0">🎓</span>
          <div className="flex-1">
            <p className="font-bold text-sm" style={{ color: "var(--foreground)" }}>
              {t.careApp.findTrainerHeading}
            </p>
            <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              {t.careApp.findTrainerDesc}
            </p>
          </div>
          <Link
            href="/antrenament"
            className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-white"
          >
            {t.careApp.searchCta}
          </Link>
        </div>
      </main>
    </AppShell>
    <BottomNav />
    </>
  );
}
