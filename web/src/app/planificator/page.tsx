import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";
import BottomNav from "@/components/BottomNav";
import { addTask, completeTask } from "./actions";
import AppShell from "@/components/AppShell";

export default async function PlanificatorPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const categoryLabels: Record<string, string> = t.plannerApp.categories;

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: myPets } = await supabase.from("pets").select("id, name").eq("owner_id", user.id);

  const { data: tasks } = await supabase
    .from("planner_tasks")
    .select("id, title, category, due_at, done, recurrence, pets(name)")
    .eq("owner_id", user.id)
    .eq("done", false)
    .order("due_at", { ascending: true });

  type TaskRow = {
    id: string;
    title: string;
    category: string;
    due_at: string;
    recurrence: string;
    pets: { name: string } | null;
  };

  return (
    <>
      <AppShell>
        <main
        className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
        <h1 className="text-xl font-bold sm:text-2xl">{t.plannerApp.pageTitle}</h1>

        {!myPets || myPets.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            {t.plannerApp.addPetFirstPrefix}{" "}
            <a href="/profil" className="text-primary underline">{t.plannerApp.profileLinkText}</a>.
          </p>
        ) : (
          <>
            {tasks && tasks.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2">
                {(tasks as unknown as TaskRow[]).map((task) => (
                  <li key={task.id} className="card-hover flex items-center justify-between rounded-xl border p-3 text-sm shadow-sm">
                    <div>
                      <p className="font-medium">
                        {categoryLabels[task.category]} — {task.title}
                      </p>
                      <p className="text-muted">
                        {task.pets?.name} · {new Date(task.due_at).toLocaleString("ro-RO")}
                        {task.recurrence !== "none" && ` · ${t.plannerApp.recurrenceLabel} ${task.recurrence === "daily" ? t.plannerApp.recurrenceDaily : t.plannerApp.recurrenceWeekly}`}
                      </p>
                    </div>
                    <form action={completeTask.bind(null, task.id)}>
                      <button className="min-h-11 rounded-full bg-primary px-4 text-xs font-semibold text-white">
                        {t.plannerApp.completeButton}
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">{t.plannerApp.noTasksText}</p>
            )}

            <h2 className="mt-8 mb-3 font-semibold">{t.plannerApp.addTaskHeading}</h2>
            <form action={addTask} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <select name="pet_id" required className="min-h-11 rounded-xl border px-3 text-sm">
                  <option value="">{t.plannerApp.petSelectPlaceholder}</option>
                  {myPets.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select name="category" className="min-h-11 rounded-xl border px-3 text-sm">
                  <option value="feeding">{categoryLabels.feeding}</option>
                  <option value="walk">{categoryLabels.walk}</option>
                  <option value="grooming">{categoryLabels.grooming}</option>
                  <option value="medication">{categoryLabels.medication}</option>
                  <option value="other">{categoryLabels.other}</option>
                </select>
              </div>
              <input name="title" placeholder={t.plannerApp.titlePlaceholder} required className="min-h-11 rounded-xl border px-3 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input name="due_at" type="datetime-local" required className="min-h-11 rounded-xl border px-3 text-sm" />
                <select name="recurrence" className="min-h-11 rounded-xl border px-3 text-sm">
                  <option value="none">{t.plannerApp.recurrenceOnce}</option>
                  <option value="daily">{t.plannerApp.recurrenceDailyOption}</option>
                  <option value="weekly">{t.plannerApp.recurrenceWeeklyOption}</option>
                </select>
              </div>
              <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
                {t.plannerApp.addTaskButton}
              </button>
            </form>
          </>
        )}
      </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
