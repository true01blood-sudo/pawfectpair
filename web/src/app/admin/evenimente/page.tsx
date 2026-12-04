import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { getT, type Locale } from "@/lib/i18n";
import { cancelPetEvent, deletePetEvent } from "../actions";

export default async function AdminEvenimentePage() {
  const { supabase } = await requireAdminModule("evenimente");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const TYPE_LABELS: Record<string, string> = {
    meetup: t.adminCoreApp.evenimente.typeMeetup,
    adoption: t.adminCoreApp.evenimente.typeAdoption,
    competition: t.adminCoreApp.evenimente.typeCompetition,
    training: t.adminCoreApp.evenimente.typeTraining,
    expo: t.adminCoreApp.evenimente.typeExpo,
    charity: t.adminCoreApp.evenimente.typeCharity,
    other: t.adminCoreApp.evenimente.typeOther,
  };

  const { data: events } = await supabase
    .from("pet_events")
    .select("id, title, event_type, city, starts_at, status, max_participants, profiles(full_name)")
    .order("starts_at", { ascending: false });

  const { data: participants } = await supabase.from("event_participants").select("event_id, status");
  const countByEvent = new Map<string, number>();
  participants?.forEach((p) => {
    if (p.status === "going") countByEvent.set(p.event_id, (countByEvent.get(p.event_id) ?? 0) + 1);
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: t.adminCoreApp.common.breadcrumbHome }, { href: "/profil", label: t.adminCoreApp.common.breadcrumbProfile }, { href: "/admin", label: t.adminCoreApp.common.breadcrumbPanel }, { label: t.adminCoreApp.evenimente.breadcrumbCurrent }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>
        {t.adminCoreApp.evenimente.title}
      </h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        {((events?.length ?? 0) === 1 ? t.adminCoreApp.evenimente.countSingular : t.adminCoreApp.evenimente.countPlural).replace("{n}", String(events?.length ?? 0))}
      </p>

      <section className="mt-6">
        {events && events.length > 0 ? (
          <div className="flex flex-col gap-2">
            {events.map((e) => {
              const organizer = e.profiles as unknown as { full_name: string } | null;
              const going = countByEvent.get(e.id) ?? 0;
              return (
                <div
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm shadow-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
                >
                  <div className="min-w-0">
                    <p className="font-medium" style={{ color: "var(--foreground)" }}>
                      {e.title} {e.status === "cancelled" && <span className="text-[10px] font-semibold" style={{ color: "#ef4444" }}>{t.adminCoreApp.evenimente.cancelledBadge}</span>}
                    </p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {TYPE_LABELS[e.event_type] ?? e.event_type} · {e.city} · {new Date(e.starts_at).toLocaleDateString(t.adminCoreApp.common.dateLocale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {organizer?.full_name ?? "?"} · {going}{e.max_participants ? `/${e.max_participants}` : ""} {going === 1 ? t.adminCoreApp.evenimente.participantSingular : t.adminCoreApp.evenimente.participantPlural}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {e.status !== "cancelled" && (
                      <form action={cancelPetEvent.bind(null, e.id)}>
                        <button className="min-h-8 rounded-full border px-3 text-xs hover:border-amber-400 hover:text-amber-600" style={{ borderColor: "var(--card-border)" }}>
                          {t.adminCoreApp.evenimente.cancelBtn}
                        </button>
                      </form>
                    )}
                    <form action={deletePetEvent.bind(null, e.id)}>
                      <button className="text-xs text-red-500 hover:underline">{t.adminCoreApp.common.delete}</button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t.adminCoreApp.evenimente.noEvents}</p>
        )}
      </section>
    </main>
  );
}
