"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

export async function logSosEvent(formData: FormData) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const TYPE_LABELS: Record<string, string> = {
    medical: t.sosApp.typeLabelMedical,
    danger: t.sosApp.typeLabelDanger,
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const pet_id = String(formData.get("pet_id") ?? "");
  const type = String(formData.get("type") ?? "medical");
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!pet_id) throw new Error(t.sosApp.selectPetError);

  await supabase.from("sos_events").insert({ pet_id, owner_id: user.id, type, notes });

  if (type === "lost") {
    redirect(`/resq/nou?pet=${pet_id}`);
  }

  // Broadcast către toate cabinetele înregistrate — inspirat de modelul
  // UrgentPet (alerta ajunge simultan la clinici, oricare poate răspunde),
  // adaptat la scara noastră: fără rază geografică (nu avem coordonate
  // pe cabinete), deci notificăm toate cabinetele active.
  if (type === "medical" || type === "danger") {
    const { data: pet } = await supabase.from("pets").select("name, species").eq("id", pet_id).maybeSingle();
    const { data: vets } = await supabase.from("vets").select("user_id").eq("country", "RO");

    if (vets && vets.length > 0) {
      const petLabel = pet?.name ? `${pet.name}${pet.species ? ` (${pet.species})` : ""}` : t.sosApp.unknownPetFallback;
      const title = `${t.sosApp.notificationTitlePrefix} ${petLabel}`;
      const body = `${TYPE_LABELS[type] ?? type}${notes ? ` — ${notes}` : ""}`;

      await Promise.all(
        vets
          .filter((v) => v.user_id)
          .map((v) =>
            supabase.rpc("create_notification", {
              p_user_id: v.user_id as string,
              p_type: "emergency",
              p_title: title,
              p_body: body,
              p_link: "/sos",
            })
          )
      );
    }
  }
}
