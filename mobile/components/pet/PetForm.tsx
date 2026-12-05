/**
 * Formular pentru adăugare/editare animal.
 * Validare inline cu schema Zod partajată.
 */
import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../theme-provider';
import { Button, Input, Card } from '../ui';
import {
  SPECIES_OPTIONS,
  PET_SEX_OPTIONS,
  SPECIES_LABELS,
  MAX_PHOTO_SIZE_MB,
  PEDIGREE_REGISTRIES,
  PetSchema,
  type PetForm,
  type Pet,
  type PetInput,
  detectOug50Category,
  oug50ChecklistActions,
  oug50Compliance,
  OUG50_ACTION_COLUMN,
  type Oug50ActionId,
} from '@pawfectpair/shared';
import { toDateInput } from '@pawfectpair/shared';
import { pickFromGallery, takePhoto, PhotoValidationError } from '../../lib/image-picker';
import { uploadPetPhoto } from '../../lib/supabase/queries';
import { useAuthStore } from '../../store/auth.store';

interface PetFormProps {
  initial?: Pet;
  onSubmit: (input: PetInput) => Promise<void>;
  submitLabel?: string;
}

export function PetForm({ initial, onSubmit, submitLabel }: PetFormProps) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [form, setForm] = useState<PetForm>({
    name: initial?.name ?? '',
    species: initial?.species ?? 'Câine',
    sex: initial?.sex ?? 'unknown',
    breed: initial?.breed ?? '',
    birth_date: initial?.birth_date ?? '',
    photo_url: initial?.photo_url ?? null,
    notes: initial?.notes ?? '',
    pedigree_registered: initial?.pedigree_registered ?? false,
    pedigree_registry: initial?.pedigree_registry ?? '',
    pedigree_number: initial?.pedigree_number ?? '',
    dangerous_breed: initial?.dangerous_breed ?? false,
    oug50_category: (initial?.oug50_category ?? 0) as PetForm['oug50_category'],
    oug50_owner_18: initial?.oug50_owner_18 ?? false,
    oug50_registration: initial?.oug50_registration ?? false,
    oug50_microchip: initial?.oug50_microchip ?? false,
    oug50_insurance: initial?.oug50_insurance ?? false,
    oug50_sign: initial?.oug50_sign ?? false,
    oug50_sterilized: initial?.oug50_sterilized ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  function set<K extends keyof PetForm>(key: K, value: PetForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handlePhoto(mode: 'gallery' | 'camera') {
    try {
      setUploading(true);
      const picked = mode === 'gallery' ? await pickFromGallery() : await takePhoto();
      if (!picked) return;
      if (!user) throw new Error(t('petForm.notAuthenticated', 'Nu ești autentificat'));
      const publicUrl = await uploadPetPhoto(picked.uri, user.id, picked.ext);
      set('photo_url', publicUrl);
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      const msg = e instanceof PhotoValidationError ? e.message : t('petForm.photoUploadError', 'Eroare la încărcarea pozei: {{detail}}', { detail });
      Alert.alert(t('petForm.photoAlertTitle', 'Imagine'), msg);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit() {
    setErrors({});
    const parsed = PetSchema.safeParse(form);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0]) map[String(issue.path[0])] = issue.message;
      }
      setErrors(map);
      return;
    }
    setBusy(true);
    try {
      const ougActive = parsed.data.species === 'Câine' && form.dangerous_breed === true;
      const detectedCat = detectOug50Category(parsed.data.breed);
      await onSubmit({
        name: parsed.data.name,
        species: parsed.data.species,
        sex: parsed.data.sex,
        breed: parsed.data.breed ?? null,
        birth_date: parsed.data.birth_date ?? null,
        photo_url: parsed.data.photo_url ?? null,
        notes: parsed.data.notes ?? null,
        // Pedigree — doar câini & pisici
        pedigree_registered:
          parsed.data.species === 'Câine' || parsed.data.species === 'Pisică'
            ? form.pedigree_registered === true
            : false,
        pedigree_registry:
          form.pedigree_registry && form.pedigree_registry.trim()
            ? form.pedigree_registry.trim()
            : null,
        pedigree_number:
          form.pedigree_number && form.pedigree_number.trim()
            ? form.pedigree_number.trim()
            : null,
        // Cadrul legal OUG 55/2002 — doar câini
        dangerous_breed: ougActive,
        oug50_category: ougActive ? (detectedCat > 0 ? detectedCat : form.oug50_category || 2) : 0,
        oug50_owner_18: ougActive ? form.oug50_owner_18 === true : false,
        oug50_registration: ougActive ? form.oug50_registration === true : false,
        oug50_microchip: ougActive ? form.oug50_microchip === true : false,
        oug50_insurance: ougActive ? form.oug50_insurance === true : false,
        oug50_sign: ougActive ? form.oug50_sign === true : false,
        oug50_sterilized: ougActive ? form.oug50_sterilized === true : false,
      });
      router.back();
    } catch (e: any) {
      Alert.alert(t('petForm.saveErrorTitle', 'Eroare'), e?.message ?? t('petForm.saveErrorDefault', 'Nu am putut salva'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      <Card>
        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.md }}>
          {form.photo_url ? (
            <Image source={{ uri: form.photo_url }} style={{ width: 140, height: 140, borderRadius: 70 }} contentFit="cover" />
          ) : (
            <View style={[styles.placeholder, { backgroundColor: theme.colors.surfaceAlt, width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={{ fontSize: 56 }}>🐾</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, justifyContent: 'center', marginTop: theme.spacing.sm }}>
          <Button title={t('petForm.galleryBtn', 'Galerie')} variant="outline" size="sm" onPress={() => handlePhoto('gallery')} loading={uploading} />
          <Button title={t('petForm.cameraBtn', 'Cameră')} variant="outline" size="sm" onPress={() => handlePhoto('camera')} loading={uploading} />
        </View>
        <Text style={{ textAlign: 'center', color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, marginTop: theme.spacing.xs }}>
          {t('petForm.photoHint', 'Max {{size}}MB · JPEG / PNG / WebP / HEIC', { size: MAX_PHOTO_SIZE_MB })}
        </Text>
      </Card>

      <Input
        label={t('petForm.nameLabel', 'Nume *')}
        value={form.name}
        onChangeText={(v) => set('name', v)}
        error={errors.name}
        placeholder={t('petForm.namePlaceholder', 'Rex')}
      />

      <View>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, fontFamily: theme.typography.fontFamilyMedium, marginBottom: theme.spacing.xs }}>{t('petForm.speciesLabel', 'Specie *')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {SPECIES_OPTIONS.map((s) => {
            const active = form.species === s;
            return (
              <Button
                key={s}
                title={s}
                variant={active ? 'primary' : 'outline'}
                size="sm"
                onPress={() => set('species', s)}
              />
            );
          })}
        </View>
        {errors.species && <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizeXs, marginTop: theme.spacing.xs }}>{errors.species}</Text>}
      </View>

      <View>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, fontFamily: theme.typography.fontFamilyMedium, marginBottom: theme.spacing.xs }}>{t('petForm.sexLabel', 'Sex *')}</Text>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          {PET_SEX_OPTIONS.map((s) => (
            <Button
              key={s}
              title={SPECIES_LABELS[s]}
              variant={form.sex === s ? 'primary' : 'outline'}
              size="sm"
              onPress={() => set('sex', s)}
            />
          ))}
        </View>
        {errors.sex && <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizeXs, marginTop: theme.spacing.xs }}>{errors.sex}</Text>}
      </View>

      <Input
        label={t('petForm.breedLabel', 'Rasă')}
        value={form.breed ?? ''}
        onChangeText={(v) => set('breed', v)}
        error={errors.breed}
        placeholder={t('petForm.breedPlaceholder', 'Labrador')}
      />

      {/* ——— Pedigree (câini & pisici) ——— */}
      {(form.species === 'Câine' || form.species === 'Pisică') && (
        <Card>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.sm }}>
            {t('petForm.pedigreeTitle', '📜 Pedigree / Carte de origine')}
          </Text>
          <View style={styles.switchRow}>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, flex: 1 }}>
              {t('petForm.hasPedigree', 'Are pedigree (carte de origine)')}
            </Text>
            <Switch
              value={form.pedigree_registered === true}
              onValueChange={(v) => set('pedigree_registered', v)}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={theme.colors.surface}
            />
          </View>
          {form.pedigree_registered === true && (
            <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.sm }}>
              <Input
                label={t('petForm.registryLabel', 'Registrul de origine')}
                value={form.pedigree_registry ?? ''}
                onChangeText={(v) => set('pedigree_registry', v)}
                placeholder={t('petForm.registryPlaceholder', 'LRC')}
                maxLength={60}
              />
              <View style={styles.registryChips}>
                {PEDIGREE_REGISTRIES.map((r) => (
                  <Button
                    key={r}
                    title={r}
                    size="sm"
                    variant={form.pedigree_registry === r ? 'primary' : 'outline'}
                    onPress={() => set('pedigree_registry', form.pedigree_registry === r ? '' : r)}
                  />
                ))}
              </View>
              <Input
                label={t('petForm.numberLabel', 'Numărul din registru')}
                value={form.pedigree_number ?? ''}
                onChangeText={(v) => set('pedigree_number', v)}
                placeholder={t('petForm.numberPlaceholder', 'ex. LRC 12345/2024')}
                maxLength={60}
              />
            </View>
          )}
        </Card>
      )}

      {/* ——— Cadrul legal OUG 55/2002 (doar câini) ——— */}
      {form.species === 'Câine' && (
        <Oug50Section form={form} set={set} />
      )}

      <Input
        label={t('petForm.birthDateLabel', 'Dată naștere (YYYY-MM-DD)')}
        value={form.birth_date ?? ''}
        onChangeText={(v) => set('birth_date', v)}
        error={errors.birth_date}
        placeholder={toDateInput()}
        helper={t('petForm.birthDateHelper', 'Lăsați gol dacă nu știți')}
      />

      <Input
        label={t('petForm.notesLabel', 'Note')}
        value={form.notes ?? ''}
        onChangeText={(v) => set('notes', v)}
        error={errors.notes}
        placeholder={t('petForm.notesPlaceholder', 'Preferințe, alergii, caracter...')}
        multiline
        numberOfLines={4}
        style={{ minHeight: 100, textAlignVertical: 'top' }}
      />

      <Button title={submitLabel ?? t('petForm.submitDefault', 'Salvează')} onPress={handleSubmit} loading={busy} fullWidth size="lg" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  placeholder: { borderRadius: 70 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  registryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  ougBanner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  ougReqRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    flex: 1,
  },
});

// ============================================================
// Sub-componentă: cadrul legal OUG 55/2002 (doar câini)
// ============================================================

const OUG_ACTION_I18N: Record<Oug50ActionId, { key: string; fallback: string }> = {
  owner_18: { key: 'petDetail.oug_owner18', fallback: 'Posesor min. 18 ani' },
  registration: { key: 'petDetail.oug_registration', fallback: 'Înregistrare la poliție (evidența câinilor periculoși)' },
  microchip: { key: 'petDetail.oug_microchip', fallback: 'Microchip / identificare (Legea 258/2013)' },
  insurance: { key: 'petDetail.oug_insurance', fallback: 'Asigurare de răspundere civilă' },
  sign: { key: 'petDetail.oug_sign', fallback: 'Afiș „Atenție câine" la poartă / ușa casei' },
  sterilized: { key: 'petDetail.oug_sterilized', fallback: 'Animal sterilizat' },
};

function Oug50Section({
  form,
  set,
}: {
  form: PetForm;
  set: <K extends keyof PetForm>(key: K, value: PetForm[K]) => void;
}) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const detected = useMemo(() => detectOug50Category(form.breed), [form.breed]);
  const active = detected > 0 || form.dangerous_breed === true;
  const category: 1 | 2 = detected === 1 ? 1 : detected === 2 ? 2 : form.oug50_category === 1 ? 1 : 2;
  const actions = useMemo(() => oug50ChecklistActions(category), [category]);
  const compliance = useMemo(
    () =>
      oug50Compliance(
        {
          oug50_owner_18: form.oug50_owner_18,
          oug50_registration: form.oug50_registration,
          oug50_microchip: form.oug50_microchip,
          oug50_insurance: form.oug50_insurance,
          oug50_sign: form.oug50_sign,
          oug50_sterilized: form.oug50_sterilized,
        },
        category
      ),
    [form.oug50_owner_18, form.oug50_registration, form.oug50_microchip, form.oug50_insurance, form.oug50_sign, form.oug50_sterilized, category]
  );

  if (!active) {
    return (
      <Card>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.xs }}>
          {t('petForm.oug50Title', '⚖️ Cadrul legal — câini periculoși (OUG 55/2002)')}
        </Text>
        <View style={styles.switchRow}>
          <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm, flex: 1 }}>
            {t('petForm.dangerousBreedDeclaration', 'Rasă potențial periculoasă (declarație)')}
          </Text>
          <Switch
            value={false}
            onValueChange={(v) => {
              set('dangerous_breed', v);
              if (v && (form.oug50_category ?? 0) === 0) set('oug50_category', 2);
            }}
            trackColor={{ false: theme.colors.border, true: theme.colors.warning }}
            thumbColor={theme.colors.surface}
          />
        </View>
      </Card>
    );
  }

  const pct = compliance.total > 0 ? Math.round((compliance.done / compliance.total) * 100) : 0;

  return (
    <Card>
      <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.xs }}>
        {t('petForm.oug50Title', '⚖️ Cadrul legal — câini periculoși (OUG 55/2002)')}
      </Text>

      <View style={[styles.ougBanner, { backgroundColor: theme.colors.warning + '18', borderColor: theme.colors.warning }]}>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, fontFamily: theme.typography.fontFamilyMedium }}>
          {t('petForm.oug50BannerText', 'Animalul face parte din categoriile reglementate de OUG 55/2002. Respectă cerințele legale de mai jos.')}
        </Text>
        <Text style={{ color: theme.colors.warning, fontSize: theme.typography.fontSizeXs, fontFamily: theme.typography.fontFamilyBold }}>
          {detected > 0 ? t('petForm.detectedFromBreed', 'Detectat automat din rasă: ') : ''}
          {category === 1 ? t('petDetail.oug_cat1', 'Categoria I — câini de luptă / atac') : t('petDetail.oug_cat2', 'Categoria II — câini agresivi')}
        </Text>
      </View>

      {/* Progres conformitate */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: theme.spacing.md }}>
        <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: compliance.complete ? theme.colors.success : theme.colors.warning }} />
        </View>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
          {compliance.complete
            ? t('petDetail.oug_compliant', '✅ Conform — toate cerințele sunt bifate')
            : t('petDetail.oug_progress', '{{done}} din {{total}} îndeplinite', { done: compliance.done, total: compliance.total })}
        </Text>
      </View>

      {/* Checklist bifabil */}
      <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, fontFamily: theme.typography.fontFamilyMedium, marginTop: theme.spacing.md, marginBottom: theme.spacing.xs }}>
        {t('petForm.legalComplianceLabel', 'Conformitate legală')}
      </Text>
      {actions.map((id) => {
        const col = OUG50_ACTION_COLUMN[id];
        const val = (form[col] as boolean | null | undefined) === true;
        return (
          <View key={id} style={styles.switchRow}>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, flex: 1 }}>
              {t(OUG_ACTION_I18N[id].key, OUG_ACTION_I18N[id].fallback)}
            </Text>
            <Switch
              value={val}
              onValueChange={(v) => set(col, v)}
              trackColor={{ false: theme.colors.border, true: theme.colors.success }}
              thumbColor={theme.colors.surface}
            />
          </View>
        );
      })}

      {/* Cerințe permanente (info) */}
      <View style={[styles.ougBanner, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border, marginTop: theme.spacing.sm }]}>
        <View style={styles.ougReqRow}>
          <Text style={{ fontSize: 14 }}>🚨</Text>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXs, flex: 1 }}>
            {t('petForm.publicSpaceRequirement', 'În spații publice: lesă scurtă + botniță — Obligatoriu prin lege')}
          </Text>
        </View>
        {category === 1 && (
          <View style={styles.ougReqRow}>
            <Text style={{ fontSize: 14 }}>🚫</Text>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXs, flex: 1 }}>
              {t('petDetail.oug_accessBanned', 'Acces interzis: localuri publice, transport în comun, piețe')}
            </Text>
          </View>
        )}
      </View>

      <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, marginTop: theme.spacing.sm }}>
        {t('petDetail.oug_disclaimer', 'ℹ️ Informații orientative — verifică legislația actualizată (OUG 55/2002, Legea 258/2013) și normele locale.')}
      </Text>
    </Card>
  );
}
