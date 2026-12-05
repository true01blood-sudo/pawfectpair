"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

export async function updateClinicProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const clinic_name = String(formData.get("clinic_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim() || null;

  if (!clinic_name) throw new Error(t.clinicApp.actions.clinicNameRequired);

  const { error } = await supabase
    .from("vets")
    .update({ clinic_name, city, address, phone, bio })
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/clinic");
  revalidatePath("/clinic/setari");
  revalidatePath("/clinic/profil");
  revalidatePath("/veterinari");
}

export async function addClinicDocument(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const { data: vet } = await supabase
    .from("vets")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!vet) throw new Error(t.clinicApp.actions.noClinicRegistered);

  const title = String(formData.get("title") ?? "").trim();
  const file_url = String(formData.get("file_url") ?? "").trim();

  if (!title || !file_url) throw new Error(t.clinicApp.actions.titleAndFileRequired);

  const { error } = await supabase
    .from("clinic_documents")
    .insert({ vet_id: vet.id, title, file_url });

  if (error) throw new Error(error.message);

  revalidatePath("/clinic/dovezi");
  revalidatePath("/clinic");
}
