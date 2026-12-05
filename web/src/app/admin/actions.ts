"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminModule } from "@/lib/admin-access";
import { getT, type Locale } from "@/lib/i18n";

async function getTr() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  return getT(locale);
}

export async function updateAppVersion(formData: FormData) {
  const { supabase } = await requireAdminModule("setari");
  const min_app_version = String(formData.get("min_app_version") ?? "").trim() || null;
  const update_message = String(formData.get("update_message") ?? "").trim() || null;
  const ios_store_url = String(formData.get("ios_store_url") ?? "").trim() || null;
  const android_store_url = String(formData.get("android_store_url") ?? "").trim() || null;

  await supabase
    .from("app_settings")
    .update({ min_app_version, update_message, ios_store_url, android_store_url, updated_at: new Date().toISOString() })
    .eq("id", true);

  revalidatePath("/admin/setari");
}

export async function updateMarkup(formData: FormData) {
  const { supabase } = await requireAdminModule("setari");
  const markup_percent = Number(formData.get("markup_percent") ?? 15);

  await supabase
    .from("app_settings")
    .update({ markup_percent, updated_at: new Date().toISOString() })
    .eq("id", true);

  revalidatePath("/admin");
}

// Demo product import from a free public sample-data API (DummyJSON).
// Not a real pet-supplier feed — used to demonstrate the import + markup pipeline
// until real supplier integrations are connected.
export async function importDemoProducts() {
  const { supabase } = await requireAdminModule("setari");
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: settings } = await supabase
    .from("app_settings")
    .select("markup_percent")
    .eq("id", true)
    .single();
  const markup = settings?.markup_percent ?? 15;

  const res = await fetch("https://dummyjson.com/products/category/pet-supplies", {
    cache: "no-store",
  });
  let items: { title: string; price: number; thumbnail: string; category: string; stock: number }[] = [];
  if (res.ok) {
    const json = await res.json();
    items = json.products ?? [];
  }
  // Fallback: general products if the pet-supplies category is empty on the demo API
  if (items.length === 0) {
    const fallback = await fetch("https://dummyjson.com/products?limit=10", { cache: "no-store" });
    const json = await fallback.json();
    items = json.products ?? [];
  }

  const rows = items.map((p) => {
    const base_price_cents = Math.round(p.price * 100);
    return {
      seller_id: user!.id,
      name: p.title,
      category: p.category,
      base_price_cents,
      price_cents: Math.round(base_price_cents * (1 + markup / 100)),
      stock: p.stock ?? 10,
      photo_url: p.thumbnail,
      source: "dummyjson-demo",
    };
  });

  if (rows.length > 0) {
    await supabase.from("products").insert(rows);
  }

  revalidatePath("/magazin");
  revalidatePath("/admin");
}

export async function deleteVet(vetId: string) {
  const { supabase } = await requireAdminModule("veterinari");

  const { error } = await supabase.from("vets").delete().eq("id", vetId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/veterinari");
  revalidatePath("/veterinari");
}

export async function toggleTrainerVerified(trainerId: string, verified: boolean) {
  const { supabase } = await requireAdminModule("antrenament");

  const { error } = await supabase.from("trainers").update({ is_verified: verified }).eq("id", trainerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/antrenament");
  revalidatePath("/antrenament");
}

export async function deleteTrainer(trainerId: string) {
  const { supabase } = await requireAdminModule("antrenament");

  const { error } = await supabase.from("trainers").delete().eq("id", trainerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/antrenament");
  revalidatePath("/antrenament");
}

export async function updateTrainingPlanActive(planId: string, isActive: boolean) {
  const { supabase } = await requireAdminModule("antrenament");

  const { error } = await supabase.from("training_plans").update({ is_active: isActive }).eq("id", planId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/antrenament");
  revalidatePath("/antrenament");
}

export async function deleteTrainingPlan(planId: string) {
  const { supabase } = await requireAdminModule("antrenament");

  const { error } = await supabase.from("training_plans").delete().eq("id", planId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/antrenament");
  revalidatePath("/antrenament");
}

export async function deleteCircle(circleId: string) {
  const { supabase } = await requireAdminModule("cercuri");

  const { error } = await supabase.from("circles").delete().eq("id", circleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/cercuri");
  revalidatePath("/cercuri");
}

export async function deleteCircleEvent(eventId: string) {
  const { supabase } = await requireAdminModule("cercuri");

  const { error } = await supabase.from("circle_events").delete().eq("id", eventId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/cercuri");
  revalidatePath("/cercuri");
}

export async function toggleListingVerified(listingId: string, verified: boolean) {
  const { supabase } = await requireAdminModule("pensiuni");

  const { error } = await supabase.from("petday_listings").update({ verified }).eq("id", listingId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/pensiuni");
  revalidatePath("/pensiuni");
}

export async function toggleListingActive(listingId: string, active: boolean) {
  const { supabase } = await requireAdminModule("pensiuni");

  const { error } = await supabase.from("petday_listings").update({ active }).eq("id", listingId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/pensiuni");
  revalidatePath("/pensiuni");
}

export async function deletePetdayListing(listingId: string) {
  const { supabase } = await requireAdminModule("pensiuni");

  const { error } = await supabase.from("petday_listings").delete().eq("id", listingId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/pensiuni");
  revalidatePath("/pensiuni");
}

export async function deletePetdayReview(reviewId: string) {
  const { supabase } = await requireAdminModule("pensiuni");

  const { error } = await supabase.from("petday_reviews").delete().eq("id", reviewId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/pensiuni");
}

export async function cancelPetEvent(eventId: string) {
  const { supabase } = await requireAdminModule("evenimente");

  const { error } = await supabase.from("pet_events").update({ status: "cancelled" }).eq("id", eventId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/evenimente");
  revalidatePath("/evenimente");
  revalidatePath(`/evenimente/${eventId}`);
  revalidatePath("/");
}

export async function deletePetEvent(eventId: string) {
  const { supabase } = await requireAdminModule("evenimente");

  const { error } = await supabase.from("pet_events").delete().eq("id", eventId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/evenimente");
  revalidatePath("/evenimente");
  revalidatePath("/");
}

export async function setDocumentStatus(documentId: string, status: "approved" | "rejected") {
  const { supabase } = await requireAdminModule("dovezi");

  const { error } = await supabase
    .from("clinic_documents")
    .update({ status })
    .eq("id", documentId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/dovezi");
  revalidatePath("/clinic");
  revalidatePath("/clinic/dovezi");
}

// listing_claims transferă user_id pe un rând din vets/business_listings
// care nu-i apartine adminului — vets nu avea politica de admin pana la
// migratia 0083, asa ca folosim clientul service_role explicit aici, nu
// doar rolul 'admin' din sesiune (vezi 0083 pentru contextul bugului).
export async function approveListingClaim(claimId: string) {
  const { supabase } = await requireAdminModule("revendicari");
  const t = await getTr();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: claim } = await supabase
    .from("listing_claims")
    .select("id, listing_type, vet_id, business_listing_id, claimant_id, status")
    .eq("id", claimId)
    .single();
  if (!claim) throw new Error(t.adminCoreApp.actions.claimNotFound);
  if (claim.status !== "pending") throw new Error(t.adminCoreApp.actions.claimAlreadyProcessed);

  const admin = createAdminClient();
  const table = claim.listing_type === "vet" ? "vets" : "business_listings";
  const listingIdCol = claim.listing_type === "vet" ? "vet_id" : "business_listing_id";
  const listingId = (claim.listing_type === "vet" ? claim.vet_id : claim.business_listing_id) as string;

  const { data: listing } = await admin.from(table).select("user_id").eq("id", listingId).single();
  if (listing?.user_id) throw new Error(t.adminCoreApp.actions.listingAlreadyClaimed);

  const { error: updateError } = await admin.from(table).update({ user_id: claim.claimant_id }).eq("id", listingId);
  if (updateError) throw new Error(updateError.message);

  const now = new Date().toISOString();

  await admin
    .from("listing_claims")
    .update({ status: "approved", reviewed_by: user?.id ?? null, reviewed_at: now })
    .eq("id", claimId);

  // Orice altă cerere în așteptare pentru același anunț devine irelevantă.
  await admin
    .from("listing_claims")
    .update({ status: "rejected", admin_note: t.adminCoreApp.actions.autoRejectedNote, reviewed_by: user?.id ?? null, reviewed_at: now })
    .eq(listingIdCol, listingId)
    .eq("status", "pending");

  revalidatePath("/admin/revendicari");
  revalidatePath("/revendica");
  revalidatePath(table === "vets" ? "/veterinari" : "/aproape");
}

export async function rejectListingClaim(claimId: string, formData: FormData) {
  const { supabase } = await requireAdminModule("revendicari");
  const { data: { user } } = await supabase.auth.getUser();
  const admin_note = String(formData.get("admin_note") ?? "").trim() || null;

  const admin = createAdminClient();
  const { error } = await admin
    .from("listing_claims")
    .update({ status: "rejected", admin_note, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() })
    .eq("id", claimId)
    .eq("status", "pending");
  if (error) throw new Error(error.message);

  revalidatePath("/admin/revendicari");
  revalidatePath("/revendica");
}

export async function addExternalPartner(formData: FormData) {
  const { supabase } = await requireAdminModule("parteneri");
  const t = await getTr();

  const category = String(formData.get("category") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const logo_emoji = String(formData.get("logo_emoji") ?? "").trim() || "🤝";
  const cta_label = String(formData.get("cta_label") ?? "").trim() || t.adminCoreApp.actions.defaultCtaLabel;
  const url = String(formData.get("url") ?? "").trim();

  if (!["telemedicina", "asigurare", "donatii"].includes(category)) throw new Error(t.adminCoreApp.actions.invalidCategory);
  if (!name) throw new Error(t.adminCoreApp.actions.partnerNameRequired);
  if (!/^https?:\/\//.test(url)) throw new Error(t.adminCoreApp.actions.urlMustStartWithHttp);

  const { error } = await supabase.from("external_partners").insert({
    category, name, description, logo_emoji, cta_label, url,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/parteneri");
  revalidatePath("/sos");
  revalidatePath("/asigurare");
  revalidatePath("/donatii");
}

export async function togglePartnerActive(partnerId: string, active: boolean) {
  const { supabase } = await requireAdminModule("parteneri");

  const { error } = await supabase.from("external_partners").update({ active }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/parteneri");
  revalidatePath("/sos");
  revalidatePath("/asigurare");
  revalidatePath("/donatii");
}

export async function deleteExternalPartner(partnerId: string) {
  const { supabase } = await requireAdminModule("parteneri");

  const { error } = await supabase.from("external_partners").delete().eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/parteneri");
  revalidatePath("/sos");
  revalidatePath("/asigurare");
  revalidatePath("/donatii");
}

export async function addArticle(formData: FormData) {
  const { supabase } = await requireAdminModule("setari");
  const t = await getTr();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const species = String(formData.get("species") ?? "general");
  const category = String(formData.get("category") ?? "").trim() || null;

  if (!title || !body) throw new Error(t.adminCoreApp.actions.titleAndBodyRequired);

  await supabase.from("edu_articles").insert({
    title,
    body,
    species,
    category,
    created_by: user!.id,
  });

  revalidatePath("/educatie");
  revalidatePath("/admin");
}

// Real pet-product data (names, brands, photos) from the free, open
// Open Pet Food Facts database. It has no retail price field (it's a
// nutrition database, not a shop), so imported items land with
// price_cents = 0 ("Preț de stabilit") until a seller sets a real price.
export async function importPetFoodFacts(formData: FormData) {
  const { supabase } = await requireAdminModule("setari");
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const category = String(formData.get("category") ?? "dog-food");

  const res = await fetch(
    `https://world.openpetfoodfacts.org/facets/categories/${encodeURIComponent(category)}.json?page_size=12&fields=product_name,brands,image_front_small_url`,
    { cache: "no-store" },
  );
  if (!res.ok) return;
  const json = await res.json();
  type PoffProduct = { product_name?: string; brands?: string; image_front_small_url?: string };
  const items: PoffProduct[] = json.products ?? [];

  const rows = items
    .filter((p) => p.product_name)
    .map((p) => ({
      seller_id: user!.id,
      name: p.brands ? `${p.product_name} (${p.brands})` : p.product_name!,
      category,
      price_cents: 0,
      stock: 10,
      photo_url: p.image_front_small_url || null,
      source: "openpetfoodfacts",
    }));

  if (rows.length > 0) {
    await supabase.from("products").insert(rows);
  }

  revalidatePath("/magazin");
  revalidatePath("/admin");
}
