import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { getT, type Locale } from "@/lib/i18n";
import { deleteCircle, deleteCircleEvent } from "../actions";

const TYPE_LABELS: Record<string, string> = {
  club: "Club",
  rescue: "Rescue",
  events: "Events",
};

export default async function AdminCercuriPage() {
  const { supabase } = await requireAdminModule("cercuri");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const [{ data: circles }, { data: events }] = await Promise.all([
    supabase
      .from("circles")
      .select("id, name, type, species, city, is_public, member_count, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("circle_events")
      .select("id, title, event_date, location, attendee_count, max_attendees, circles(name)")
      .order("event_date", { ascending: false })
      .limit(30),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: t.adminCoreApp.common.breadcrumbHome }, { href: "/profil", label: t.adminCoreApp.common.breadcrumbProfile }, { href: "/admin", label: t.adminCoreApp.common.breadcrumbPanel }, { label: t.adminCoreApp.cercuri.breadcrumbCurrent }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
        {t.adminCoreApp.cercuri.title}
      </h1>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
          {t.adminCoreApp.cercuri.circlesHeading} ({circles?.length ?? 0})
        </h2>
        {circles && circles.length > 0 ? (
          <div className="flex flex-col gap-2">
            {circles.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
              >
                <div className="min-w-0">
                  <p className="font-medium" style={{ color: "var(--foreground)" }}>
                    {c.name} {!c.is_public && <span className="text-[10px] font-semibold" style={{ color: "var(--muted)" }}>{t.adminCoreApp.cercuri.privateBadge}</span>}
                  </p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>
                    {TYPE_LABELS[c.type] ?? c.type} · {c.city ?? t.adminCoreApp.common.unspecifiedCity} · {c.member_count} {t.adminCoreApp.cercuri.membersWord} · {new Date(c.created_at).toLocaleDateString(t.adminCoreApp.common.dateLocale)}
                  </p>
                </div>
                <form action={deleteCircle.bind(null, c.id)}>
                  <button className="text-xs text-red-500 hover:underline">{t.adminCoreApp.common.delete}</button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.adminCoreApp.cercuri.noCircles}</p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "var(--muted)" }}>
          {t.adminCoreApp.cercuri.eventsHeading} ({events?.length ?? 0})
        </h2>
        {events && events.length > 0 ? (
          <div className="flex flex-col gap-2">
            {events.map((e) => {
              const circle = e.circles as unknown as { name: string } | null;
              return (
                <div
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate" style={{ color: "var(--foreground)" }}>{e.title}</p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {circle?.name ?? "?"} · {new Date(e.event_date).toLocaleDateString(t.adminCoreApp.common.dateLocale)} · {e.location ?? t.adminCoreApp.common.noLocation} · {e.attendee_count}{e.max_attendees ? `/${e.max_attendees}` : ""} {t.adminCoreApp.cercuri.participantsWord}
                    </p>
                  </div>
                  <form action={deleteCircleEvent.bind(null, e.id)}>
                    <button className="text-xs text-red-500 hover:underline">{t.adminCoreApp.common.delete}</button>
                  </form>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.adminCoreApp.cercuri.noEvents}</p>
        )}
      </section>
    </main>
  );
}
