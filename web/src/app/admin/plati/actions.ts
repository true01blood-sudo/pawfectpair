"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import { getT, type Locale } from "@/lib/i18n";

async function requireAdmin() {
  const { supabase } = await requireAdminModule("plati");
  return supabase;
}

const KNOWN_PROVIDERS = ["stripe", "payu", "netopia", "revolut", "paypal", "bank_transfer"] as const;

export async function updatePaymentProvider(formData: FormData) {
  const supabase = await requireAdmin();
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const provider = String(formData.get("provider") ?? "");
  if (!KNOWN_PROVIDERS.includes(provider as (typeof KNOWN_PROVIDERS)[number])) {
    throw new Error(t.adminOpsApp.plati.unknownProviderError);
  }

  const enabled = formData.get("enabled") === "on";
  const test_mode = formData.get("test_mode") === "on";
  const public_key = String(formData.get("public_key") ?? "").trim() || null;
  const secret_key_input = String(formData.get("secret_key") ?? "").trim();
  const webhook_secret = String(formData.get("webhook_secret") ?? "").trim() || null;

  const patch: Record<string, unknown> = {
    enabled,
    test_mode,
    public_key,
    webhook_secret,
    updated_at: new Date().toISOString(),
  };
  // Cheia secretă nu e pre-completată în formular (nu o retrimitem niciodată
  // către client) — o actualizăm doar dacă adminul a scris ceva nou în câmp.
  if (secret_key_input) patch.secret_key = secret_key_input;

  const { error } = await supabase
    .from("subscription_payment_providers")
    .update(patch)
    .eq("provider", provider);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/plati");
}

/** Transfer bancar nu are chei API — doar IBAN/bancă/titular, stocate in extra (jsonb). */
export async function updateBankTransferConfig(formData: FormData) {
  const supabase = await requireAdmin();

  const enabled = formData.get("enabled") === "on";
  const iban = String(formData.get("iban") ?? "").trim();
  const bank_name = String(formData.get("bank_name") ?? "").trim();
  const account_holder = String(formData.get("account_holder") ?? "").trim();
  const swift = String(formData.get("swift") ?? "").trim();

  const { error } = await supabase
    .from("subscription_payment_providers")
    .update({
      enabled,
      extra: { iban, bank_name, account_holder, swift },
      updated_at: new Date().toISOString(),
    })
    .eq("provider", "bank_transfer");
  if (error) throw new Error(error.message);

  revalidatePath("/admin/plati");
}

/**
 * Netopia are 3 credențiale, nu 2 — cheia API (secret_key), semnătura POS
 * (public_key) și certificatul public pentru verificarea notificărilor
 * (extra.public_key_cert, un PEM pe mai multe linii) — nu încape în
 * formularul generic (public_key/secret_key/webhook_secret).
 */
export async function updateNetopiaConfig(formData: FormData) {
  const supabase = await requireAdmin();

  const enabled = formData.get("enabled") === "on";
  const test_mode = formData.get("test_mode") === "on";
  const pos_signature = String(formData.get("pos_signature") ?? "").trim() || null;
  const api_key_input = String(formData.get("api_key") ?? "").trim();
  const public_key_cert = String(formData.get("public_key_cert") ?? "").trim();

  const patch: Record<string, unknown> = {
    enabled,
    test_mode,
    public_key: pos_signature,
    extra: { public_key_cert },
    updated_at: new Date().toISOString(),
  };
  if (api_key_input) patch.secret_key = api_key_input;

  const { error } = await supabase.from("subscription_payment_providers").update(patch).eq("provider", "netopia");
  if (error) throw new Error(error.message);

  revalidatePath("/admin/plati");
}

/** Adminul confirma manual ca a vazut banii in cont — upgradeaza profilul la planul cerut, valabil 1 an de la confirmare. */
export async function confirmBankTransfer(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Lipsește id-ul transferului.");

  const { data: transfer, error: fetchError } = await supabase
    .from("pending_bank_transfers")
    .select("user_id, plan, status")
    .eq("id", id)
    .single();
  if (fetchError || !transfer) throw new Error(fetchError?.message ?? "Transfer inexistent.");
  if (transfer.status !== "pending") return;

  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const [{ error: profileError }, { error: transferError }] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        plan: transfer.plan,
        plan_source: "purchased",
        plan_purchased_at: now.toISOString(),
        plan_expires_at: expiresAt.toISOString(),
      })
      .eq("id", transfer.user_id),
    supabase
      .from("pending_bank_transfers")
      .update({ status: "confirmed", confirmed_at: now.toISOString() })
      .eq("id", id),
  ]);
  if (profileError) throw new Error(profileError.message);
  if (transferError) throw new Error(transferError.message);

  revalidatePath("/admin/plati");
}

export async function rejectBankTransfer(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Lipsește id-ul transferului.");

  const { error } = await supabase
    .from("pending_bank_transfers")
    .update({ status: "rejected" })
    .eq("id", id)
    .eq("status", "pending");
  if (error) throw new Error(error.message);

  revalidatePath("/admin/plati");
}
