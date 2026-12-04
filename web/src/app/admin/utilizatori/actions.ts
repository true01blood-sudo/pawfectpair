"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/");
  return { supabase, adminId: user.id };
}

export async function changeRole(userId: string, formData: FormData) {
  const { supabase, adminId } = await requireAdmin();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  if (userId === adminId) throw new Error(t.adminOpsApp.utilizatori.cannotChangeOwnRoleError);
  const role = String(formData.get("role") ?? "user");
  // admin_modules contează doar pentru role='staff' — curățat la orice alt rol,
  // ca lista din UI să nu arate module "permise" pentru un cont care nu mai e staff.
  const adminModules = role === "staff" ? formData.getAll("admin_modules").map(String) : [];
  await supabase.from("profiles").update({ role, admin_modules: adminModules }).eq("id", userId);
  revalidatePath("/admin/utilizatori");
}

export async function banUser(userId: string, ban: boolean) {
  const { supabase, adminId } = await requireAdmin();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  if (userId === adminId) throw new Error(t.adminOpsApp.utilizatori.cannotBanSelfError);
  await supabase.from("profiles").update({ is_banned: ban }).eq("id", userId);
  revalidatePath("/admin/utilizatori");
}

export async function verifyUser(userId: string, verify: boolean) {
  const { supabase } = await requireAdmin();
  await supabase.from("profiles").update({ is_verified: verify }).eq("id", userId);
  revalidatePath("/admin/utilizatori");
}

export async function removeUserContent(userId: string) {
  const { supabase, adminId } = await requireAdmin();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  if (userId === adminId) throw new Error(t.adminOpsApp.utilizatori.cannotRemoveOwnContentError);
  await Promise.all([
    supabase.from("pets").delete().eq("owner_id", userId),
    supabase.from("adoption_listings").delete().eq("posted_by", userId),
    supabase.from("products").delete().eq("seller_id", userId),
    supabase.from("vets").delete().eq("user_id", userId),
    supabase.from("forum_posts").delete().eq("author_id", userId),
    supabase.from("resq_cases").delete().eq("reporter_id", userId),
  ]);
  revalidatePath("/admin/utilizatori");
}
