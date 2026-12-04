import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { createPost } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

export default async function ForumNouPage() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-xl font-bold sm:text-2xl">{t.forumApp.newPost.title}</h1>
      <form action={createPost} className="mt-6 flex flex-col gap-4">
        <select name="category" className="min-h-11 rounded-xl border px-3 text-sm">
          <option value="">{t.forumApp.categories.none}</option>
          <option value="Sănătate">{t.forumApp.categories.health}</option>
          <option value="Dresaj">{t.forumApp.categories.training}</option>
          <option value="Nutriție">{t.forumApp.categories.nutrition}</option>
          <option value="Adopții">{t.forumApp.categories.adoption}</option>
          <option value="Urgențe">{t.forumApp.categories.emergency}</option>
          <option value="Recomandări">{t.forumApp.categories.recommendations}</option>
        </select>
        <input name="title" placeholder={t.forumApp.newPost.titlePlaceholder} required className="min-h-11 rounded-xl border px-4" />
        <textarea name="body" placeholder={t.forumApp.newPost.bodyPlaceholder} rows={6} required className="rounded-xl border p-4" />
        <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
          {t.forumApp.newPost.submitButton}
        </button>
      </form>
    </main>
  );
}
