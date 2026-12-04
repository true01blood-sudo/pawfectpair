import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import BottomNav from "@/components/BottomNav";
import PageBanner from "@/components/PageBanner";
import AppShell from "@/components/AppShell";
import { getT, type Locale } from "@/lib/i18n";

// Valorile categoriilor rămân în română — sunt stocate ca atare în coloana
// `category` din forum_posts și folosite ca atare în query string / filtrare.
// Doar eticheta afișată este tradusă (vezi CATEGORY_META mai jos).
const CATEGORY_META = [
  { value: "Sănătate", key: "health" as const },
  { value: "Dresaj", key: "training" as const },
  { value: "Nutriție", key: "nutrition" as const },
  { value: "Adopții", key: "adoption" as const },
  { value: "Urgențe", key: "emergency" as const },
  { value: "Recomandări", key: "recommendations" as const },
];

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const { categorie } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("forum_posts")
    .select("id, title, body, category, created_at, profiles(full_name)")
    .order("created_at", { ascending: false });
  if (categorie) query = query.eq("category", categorie);
  const { data: posts } = await query;

  type PostRow = {
    id: string;
    title: string;
    body: string;
    category: string | null;
    created_at: string;
    profiles: { full_name: string } | null;
  };

  return (
    <>
      <AppShell>
        <main
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-4 pb-24 sm:px-6 lg:px-8 md:pb-8">
        <PageBanner src="/images/pexels-forum.jpg" alt={t.forumApp.list.bannerAlt} title={t.forumApp.list.title} subtitle={t.forumApp.list.subtitle} />
        <div className="flex justify-end">
          <Link href="/forum/nou" className="flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white">
            {t.forumApp.list.newPostLink}
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/forum" className={`flex min-h-11 items-center rounded-full border px-4 text-sm ${!categorie ? "border-primary bg-primary text-white" : "text-muted border-card-border"}`}>
            {t.forumApp.list.allTab}
          </Link>
          {CATEGORY_META.map((c) => (
            <Link key={c.value} href={`/forum?categorie=${encodeURIComponent(c.value)}`} className={`flex min-h-11 items-center rounded-full border px-4 text-sm ${categorie === c.value ? "border-primary bg-primary text-white" : "text-muted border-card-border"}`}>
              {t.forumApp.categories[c.key]}
            </Link>
          ))}
        </div>

        {posts && posts.length > 0 ? (
          <ul className="mt-6 flex flex-col gap-3">
            {(posts as unknown as PostRow[]).map((p) => (
              <li key={p.id}>
                <Link href={`/forum/${p.id}`} className="card-hover block rounded-2xl border border-card-border bg-card p-4 shadow-sm hover:border-primary">
                  {p.category && (
                    <span className="text-xs font-semibold uppercase tracking-wide text-primary">{p.category}</span>
                  )}
                  <p className="mt-1 font-semibold">{p.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{p.body}</p>
                  <p className="mt-2 text-xs text-muted opacity-70">{p.profiles?.full_name || t.forumApp.list.defaultAuthor}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-card-border p-8 text-center text-sm text-muted">
            {t.forumApp.list.emptyState}
          </p>
        )}
      </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
