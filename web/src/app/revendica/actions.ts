"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

export type ClaimListingType = "vet" | "business";

export async function submitClaim(type: ClaimListingType, listingId: string, formData: FormData) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const contact_phone = String(formData.get("contact_phone") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim() || null;
  const proof_url = String(formData.get("proof_url") ?? "").trim() || null;

  if (contact_phone.length < 6) {
    throw new Error(t.claimApp.phoneRequiredError);
  }

  const table = type === "vet" ? "vets" : "business_listings";
  const { data: listing } = await supabase
    .from(table)
    .select("id, user_id")
    .eq("id", listingId)
    .maybeSingle();

  if (!listing) throw new Error(t.claimApp.listingNotFoundError);
  if (listing.user_id) throw new Error(t.claimApp.alreadyClaimedError);

  const { error } = await supabase.from("listing_claims").insert({
    listing_type: type === "vet" ? "vet" : "business_listing",
    vet_id: type === "vet" ? listingId : null,
    business_listing_id: type === "business" ? listingId : null,
    claimant_id: user.id,
    contact_phone,
    note,
    proof_url,
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error(t.claimApp.pendingRequestError);
    }
    throw new Error(error.message);
  }

  revalidatePath("/revendica");
  revalidatePath(`/revendica/${type}/${listingId}`);
  redirect("/revendica?trimis=1");
}
