import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BottomNav from "@/components/BottomNav";
import ImageUpload from "@/components/ImageUpload";
import { submitClaim, type ClaimListingType } from "../../actions";
import { getT, type Locale } from "@/lib/i18n";

export default async function RevendicaDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const { type: rawType, id } = await params;
  if (rawType !== "vet" && rawType !== "business") notFound();
  const type = rawType as ClaimListingType;

  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const table = type === "vet" ? "vets" : "business_listings";
  const nameField = type === "vet" ? "clinic_name" : "name";

  const { data: listing } = await supabase
    .from(table)
    .select(`id, ${nameField}, city, address, phone, user_id`)
    .eq("id", id)
    .maybeSingle<{ id: string; clinic_name?: string; name?: string; city: string | null; address: string | null; phone: string | null; user_id: string | null }>();

  if (!listing) notFound();

  const name = type === "vet" ? listing.clinic_name : listing.name;

  const { data: pendingClaim } = await supabase
    .from("listing_claims")
    .select("id, status")
    .eq("claimant_id", user.id)
    .eq(type === "vet" ? "vet_id" : "business_listing_id", id)
    .eq("status", "pending")
    .maybeSingle();

  const inputStyle = { borderColor: "var(--card-border)", color: "var(--foreground)", background: "var(--card-bg)" };

  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
          <Link href="/revendica" className="text-sm hover:underline" style={{ color: "var(--primary)" }}>
            {t.claimApp.backToSearch}
          </Link>

          <div className="mt-4 rounded-2xl border p-4" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
            <p className="font-semibold" style={{ color: "var(--foreground)" }}>{name}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
              {[listing.address, listing.city].filter(Boolean).join(", ") || t.claimApp.noAddressLabel}
              {listing.phone ? ` · ${listing.phone}` : ""}
            </p>
          </div>

          {listing.user_id ? (
            <p className="mt-6 rounded-2xl border p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
              {t.claimApp.alreadyClaimedByOther}
            </p>
          ) : pendingClaim ? (
            <p className="mt-6 rounded-2xl border p-6 text-center text-sm" style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}>
              {t.claimApp.pendingClaimPrefix}{" "}
              <Link href="/revendica" className="hover:underline" style={{ color: "var(--primary)" }}>{t.claimApp.title}</Link>.
            </p>
          ) : (
            <form action={submitClaim.bind(null, type, id)} className="mt-6 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.claimApp.phoneLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  name="contact_phone"
                  type="tel"
                  required
                  placeholder={t.claimApp.phonePlaceholder}
                  className="w-full min-h-11 rounded-xl border px-4 text-sm"
                  style={inputStyle}
                />
                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t.claimApp.phoneHint}</p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--muted)" }}>
                  {t.claimApp.noteLabel}
                </label>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={600}
                  placeholder={t.claimApp.notePlaceholder}
                  className="w-full rounded-xl border px-4 py-2.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <ImageUpload name="proof_url" label={t.claimApp.proofLabel} />

              <button
                type="submit"
                className="self-start rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ background: "var(--primary)" }}
              >
                {t.claimApp.submitButton}
              </button>
            </form>
          )}
        </main>
      </AppShell>
      <BottomNav />
    </>
  );
}
