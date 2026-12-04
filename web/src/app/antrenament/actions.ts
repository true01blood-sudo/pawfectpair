"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

export async function requestTrainerBooking(trainerId: string, formData: FormData) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const pet_id = String(formData.get("pet_id") ?? "");
  const requestedAt = String(formData.get("requested_at") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!pet_id || !requestedAt) throw new Error(t.trainingApp.errorPetDateRequired);

  const { error } = await supabase.from("trainer_bookings").insert({
    trainer_id: trainerId,
    pet_id,
    owner_id: user.id,
    requested_at: new Date(requestedAt).toISOString(),
    notes,
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/antrenament/antrenori/${trainerId}`);
  revalidatePath("/programari");
}
