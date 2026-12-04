import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getUser } from "@/lib/supabase/server";
import { addMedicalRecord, addWeightLog, updatePet, deletePet } from "./actions";
import { PetPlaceholder } from "@/components/PawPlaceholder";
import BackLink from "@/components/BackLink";
import ImageUpload from "@/components/ImageUpload";
import DeleteButton from "@/components/DeleteButton";
import { SPECIES_OPTIONS } from "@/lib/species";
import { getT, type Locale } from "@/lib/i18n";

function isSoon(dateStr: string | null) {
  if (!dateStr) return false;
  const due = new Date(dateStr).getTime();
  const in30days = Date.now() + 30 * 24 * 60 * 60 * 1000;
  return due <= in30days;
}

export default async function PetHealthPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);
  const typeLabels = t.petsApp.typeLabels as Record<string, string>;
  const supabase = await createClient();
  const user = await getUser();
  if (!user) redirect("/login");

  const { data: petBase } = await supabase
    .from("pets")
    .select("id, owner_id, name, species, breed, birth_date, sex, weight_kg, photo_url, created_at, updated_at")
    .eq("id", id)
    .single();
  if (!petBase || petBase.owner_id !== user.id) notFound();

  const { data: privateFields } = await supabase.rpc("get_my_pets_private_fields") as {
    data: { pet_id: string; notes: string | null }[] | null;
  };
  const myPrivateFields = privateFields?.find((p) => p.pet_id === id);
  const pet = { ...petBase, notes: myPrivateFields?.notes ?? null };

  const { data: records } = await supabase
    .from("medical_records")
    .select("*")
    .eq("pet_id", id)
    .order("record_date", { ascending: false });

  const { data: weights } = await supabase
    .from("weight_logs")
    .select("weight_kg, logged_at")
    .eq("pet_id", id)
    .order("logged_at", { ascending: false })
    .limit(6);

  const upcoming = (records ?? []).filter((r) => isSoon(r.next_due_date));

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8">
      <BackLink href="/profil" label={t.petsApp.backToProfile} />
      <div className="flex items-center gap-4">
        {pet.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pet.photo_url} alt={pet.name} className="h-20 w-20 rounded-2xl object-cover" />
        ) : (
          <PetPlaceholder className="h-20 w-20 rounded-2xl" />
        )}
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">{pet.name} {t.petsApp.medicalFileTitleSuffix}</h1>
        </div>
      </div>
      <p className="text-sm text-muted">
        {pet.breed || pet.species}
        {pet.weight_kg ? ` · ${pet.weight_kg} kg` : ""}
      </p>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold">{t.petsApp.editPetProfileHeading}</h2>
        <form action={updatePet.bind(null, id)} className="grid grid-cols-2 gap-3 rounded-2xl border p-4 shadow-sm sm:grid-cols-3">
          <input name="name" placeholder={t.petsApp.nameLabel} defaultValue={pet.name} required className="min-h-11 rounded-xl border px-3 text-sm" />
          <select name="species" defaultValue={pet.species} required className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="">{t.petsApp.speciesLabel}</option>
            {SPECIES_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select name="sex" defaultValue={pet.sex ?? "unknown"} className="min-h-11 rounded-xl border px-3 text-sm">
            <option value="unknown">{t.petsApp.sexUnknownOption}</option>
            <option value="male">{t.petsApp.maleOption}</option>
            <option value="female">{t.petsApp.femaleOption}</option>
          </select>
          <input name="breed" placeholder={t.petsApp.breedOptionalPlaceholder} defaultValue={pet.breed ?? ""} className="min-h-11 rounded-xl border px-3 text-sm" />
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">{t.petsApp.birthDateLabel}</label>
            <input name="birth_date" type="date" defaultValue={pet.birth_date ?? ""} className="min-h-11 rounded-xl border px-3 text-sm" />
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <ImageUpload name="photo_url" label={t.petsApp.photoLabel} defaultValue={pet.photo_url ?? ""} />
          </div>
          <textarea
            name="notes"
            placeholder={t.petsApp.medicalNotesPlaceholder}
            defaultValue={pet.notes ?? ""}
            rows={2}
            className="col-span-2 rounded-xl border p-3 text-sm sm:col-span-3"
          />
          <div className="col-span-2 flex items-center gap-3 sm:col-span-3">
            <button className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white">
              {t.petsApp.saveChangesBtn}
            </button>
            <DeleteButton
              action={deletePet.bind(null, id)}
              confirmText={`${t.petsApp.deleteConfirmPrefix} ${pet.name}${t.petsApp.deleteConfirmSuffix}`}
            >
              {t.petsApp.deletePetBtn}
            </DeleteButton>
          </div>
        </form>
      </section>

      {upcoming.length > 0 && (
        <section className="mt-4 rounded-2xl bg-primary/10 p-4">
          <p className="mb-2 text-sm font-semibold text-primary">{t.petsApp.upcomingDuesHeading}</p>
          <ul className="space-y-1 text-sm">
            {upcoming.map((r) => (
              <li key={r.id}>
                {typeLabels[r.type]} — {r.title} · {r.next_due_date}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">{t.petsApp.weightHeading}</h2>
        {weights && weights.length > 0 ? (
          <ul className="flex flex-wrap gap-2 text-sm">
            {weights.map((w, i) => (
              <li key={i} className="rounded-full border px-3 py-1">
                {w.weight_kg} kg <span className="text-muted">· {w.logged_at}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t.petsApp.noWeightRecords}</p>
        )}
        <form action={addWeightLog.bind(null, id)} className="mt-3 flex gap-2">
          <input
            name="weight_kg"
            type="number"
            min="0"
            step="0.1"
            placeholder={t.petsApp.weightPlaceholder}
            required
            className="min-h-11 w-32 rounded-xl border px-3 text-sm"
          />
          <button className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-white">
            {t.petsApp.addBtn}
          </button>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">{t.petsApp.medicalHistoryHeading}</h2>
        {records && records.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {records.map((r) => (
              <li key={r.id} className="rounded-xl border p-3 text-sm">
                <p className="font-medium">
                  {typeLabels[r.type] ?? r.type} — {r.title}
                </p>
                <p className="text-muted">
                  {r.record_date}
                  {r.next_due_date ? ` · ${t.petsApp.nextDueLabel}: ${r.next_due_date}` : ""}
                </p>
                {r.notes && <p className="mt-1 text-muted">{r.notes}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t.petsApp.noMedicalEvents}</p>
        )}

        <form action={addMedicalRecord.bind(null, id)} className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <select name="type" className="min-h-11 rounded-xl border px-3 text-sm">
              <option value="vaccination">{t.petsApp.addRecordTypeOptions.vaccination}</option>
              <option value="treatment">{t.petsApp.addRecordTypeOptions.treatment}</option>
              <option value="surgery">{t.petsApp.addRecordTypeOptions.surgery}</option>
              <option value="checkup">{t.petsApp.addRecordTypeOptions.checkup}</option>
              <option value="allergy">{t.petsApp.addRecordTypeOptions.allergy}</option>
              <option value="other">{t.petsApp.addRecordTypeOptions.other}</option>
            </select>
            <input name="title" placeholder={t.petsApp.titleWithExamplePlaceholder} required className="min-h-11 rounded-xl border px-3 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted">{t.petsApp.dateLabel}</label>
              <input name="record_date" type="date" className="min-h-11 rounded-xl border px-3 text-sm" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted">{t.petsApp.nextDueDateOptionalLabel}</label>
              <input name="next_due_date" type="date" className="min-h-11 rounded-xl border px-3 text-sm" />
            </div>
          </div>
          <textarea name="notes" placeholder={t.petsApp.notesPlaceholder} rows={3} className="rounded-xl border p-3 text-sm" />
          <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white">
            {t.petsApp.addToRecordBtn}
          </button>
        </form>
      </section>
    </main>
  );
}
