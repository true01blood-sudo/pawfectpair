import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { reportCase } from "../actions";
import { getT, type Locale } from "@/lib/i18n";

export default async function ResqNouPage({
  searchParams,
}: {
  searchParams: Promise<{ pet?: string }>;
}) {
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const { pet: petIdParam } = await searchParams;
  const { data: myPets } = await supabase.from("pets").select("id, name, species").eq("owner_id", user.id);
  const prefill = myPets?.find((p) => p.id === petIdParam);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-xl font-bold sm:text-2xl">{t.resqApp.newCase.heading}</h1>

      <form action={reportCase} className="mt-6 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm">
            <input type="radio" name="type" value="lost" defaultChecked /> {t.resqApp.newCase.radioLost}
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm">
            <input type="radio" name="type" value="found" /> {t.resqApp.newCase.radioFound}
          </label>
        </div>

        {myPets && myPets.length > 0 && (
          <select name="pet_id" defaultValue={prefill?.id ?? ""} className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="">{t.resqApp.newCase.noneOfMyPets}</option>
            {myPets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}

        <input name="name" placeholder={t.resqApp.newCase.namePlaceholder} defaultValue={prefill?.name} required className="min-h-11 rounded-xl border px-4" />
        <input name="species" placeholder={t.resqApp.newCase.speciesPlaceholder} defaultValue={prefill?.species} required className="min-h-11 rounded-xl border px-4" />
        <div className="grid grid-cols-2 gap-3">
          <input name="city" placeholder={t.resqApp.newCase.cityPlaceholder} className="min-h-11 rounded-xl border px-4" />
          <input name="last_seen_location" placeholder={t.resqApp.newCase.lastSeenPlaceholder} className="min-h-11 rounded-xl border px-4" />
        </div>
        <input name="contact_phone" placeholder={t.resqApp.newCase.phonePlaceholder} className="min-h-11 rounded-xl border px-4" />
        <textarea name="description" placeholder={t.resqApp.newCase.descriptionPlaceholder} rows={4} className="rounded-xl border p-4" />

        <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
          {t.resqApp.newCase.submit}
        </button>
      </form>
    </main>
  );
}
