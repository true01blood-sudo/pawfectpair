"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getT, type Locale } from "@/lib/i18n";

async function getLocalT() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  return getT(locale);
}

export async function createPost(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;

  if (!title || !body) {
    const t = await getLocalT();
    throw new Error(t.forumApp.errors.titleBodyRequired);
  }

  const { data, error } = await supabase
    .from("forum_posts")
    .insert({ author_id: user.id, title, body, category })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  redirect(`/forum/${data.id}`);
}

export async function addComment(postId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  await supabase.from("forum_comments").insert({ post_id: postId, author_id: user.id, body });
  revalidatePath(`/forum/${postId}`);
}
