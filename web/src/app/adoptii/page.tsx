import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import BottomNav from "@/components/BottomNav";
import { PetPlaceholder } from "@/components/PawPlaceholder";
import PageBanner from "@/components/PageBanner";
import AppShell from "@/components/AppShell";
import { getT, type Locale } from "@/lib/i18n";

const speciesOptions = ["Toate", "Câine", "Pisică", "Altele"];

export default async function AdoptiiPage({
  searchParams,
}: {
  searchParams: Promise<{ specie?: string }>;
}) {
  const { specie } = await searchParams;
  const supabase = await createClient();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  let query = supabase
    .from("adoption_listings")
    .select("id, name, species, breed, age_years, city, photo_url, status")
    .eq("status", "available")
    .order("created_at", { ascending: false });

  if (specie && specie !== "Toate") {
    query = query.ilike("species", specie);
  }

  const { data: listings } = await query;

  return (
    <>
      <AppShell>
        <main
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-24 sm:px-6 lg:px-8 md:pb-8">
        <PageBanner src="/images/pexels-hero.jpg" alt={t.adoptionApp.browse.bannerAlt} title={t.adoptionApp.browse.title} subtitle={t.adoptionApp.browse.subtitle} />
        <div className="flex justify-end">
          <Link
            href="/adoptii/adauga"
            className="flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white"
          >
            {t.adoptionApp.browse.addListing}
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {speciesOptions.map((s) => {
            const active = (specie ?? "Toate") === s;
            return (
              <Link
                key={s}
                href={s === "Toate" ? "/adoptii" : `/adoptii?specie=${encodeURIComponent(s)}`}
                className={`flex min-h-11 items-center rounded-full border px-4 text-sm ${
                  active ? "border-primary bg-primary text-white" : "text-muted border-card-border"
                }`}
              >
                {t.adoptionApp.browse.speciesFilterLabels[s] ?? s}
              </Link>
            );
          })}
        </div>

        {listings && listings.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {listings.map((pet) => (
              <Link
                key={pet.id}
                href={`/adoptii/${pet.id}`}
                className="card-hover rounded-2xl border border-card-border bg-card p-3 shadow-sm hover:border-primary"
              >
                {pet.photo_url ? (
                  <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-xl">
                    <Image src={pet.photo_url} alt={pet.name} fill sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw" className="object-cover" />
                  </div>
                ) : (
                  <PetPlaceholder className="mb-2 aspect-square w-full rounded-xl" />
                )}
                <p className="truncate font-medium">{pet.name}</p>
                <p className="truncate text-xs text-muted">
                  {pet.breed || pet.species}
                  {pet.age_years ? ` · ${pet.age_years} ${t.adoptionApp.browse.ageSuffix}` : ""}
                  {pet.city ? ` · ${pet.city}` : ""}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-card-border p-8 text-center text-sm text-muted">
            {t.adoptionApp.browse.emptyFiltered}
          </p>
        )}
      </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
