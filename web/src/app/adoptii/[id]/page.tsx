import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import AdoptiiDetailClient from "./AdoptiiDetailClient";
import { getT, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const { data } = await supabase
    .from("adoption_listings")
    .select("name, breed, species")
    .eq("id", id)
    .single();
  return {
    title: data ? t.adoptionApp.detail.metaTitle(data.name, data.breed ?? data.species) : t.adoptionApp.detail.metaTitleFallback,
  };
}

export default async function AdoptieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // Anuntul si userul curent nu depind unul de altul — pornite in paralel
  const [{ data: listing }, user] = await Promise.all([
    supabase.from("adoption_listings").select("*").eq("id", id).single(),
    getUser(),
  ]);

  if (!listing) notFound();

  const isOwner = user?.id === listing.posted_by;

  const { data: myApplication } = user && !isOwner
    ? await supabase
        .from("adoption_applications")
        .select("id, status")
        .eq("listing_id", id)
        .eq("applicant_id", user.id)
        .maybeSingle()
    : { data: null };

  return (
    <>
      <AppShell>
        <main className="flex-1 overflow-y-auto pb-24 md:pb-6">
          <AdoptiiDetailClient
            listing={listing as Parameters<typeof AdoptiiDetailClient>[0]["listing"]}
            isLoggedIn={!!user}
            isOwner={isOwner}
            myApplication={myApplication}
          />
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
