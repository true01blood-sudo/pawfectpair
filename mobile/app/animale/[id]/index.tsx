/**
 * Fișa medicală a animalului — istoric medical, scadențe, log greutate,
 * acțiuni: edit profil, greutate, adăugare înregistrare medicală.
 */
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Alert, Modal, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../components/theme-provider';
import { Button, Card, StateView, Input } from '../../../components/ui';
import { MedicalRecordItem, WeightChart } from '../../../components/medical';
import {
  usePet, useMedicalRecords, useWeightLogs,
  useCreateMedicalRecord, useUpdateMedicalRecord, useDeleteMedicalRecord, useAddWeightLog,
} from '../../../hooks';
import {
  SPECIES_EMOJI, SPECIES_LABELS, calcAge, formatDateRO, toDateInput,
  MEDICAL_TYPE_OPTIONS, MEDICAL_TYPE_LABELS,
  detectOug50Category, oug50Compliance, oug50ChecklistActions, OUG50_ACTION_COLUMN,
} from '@pawfectpair/shared';
import type { MedicalType, MedicalRecord, Pet } from '@pawfectpair/shared';

const OUG_ACTION_I18N: Record<string, { key: string; fallback: string }> = {
  owner_18: { key: 'petDetail.oug_owner18', fallback: 'Posesor min. 18 ani' },
  registration: { key: 'petDetail.oug_registration', fallback: 'Înregistrare la poliție (evidența câinilor periculoși)' },
  microchip: { key: 'petDetail.oug_microchip', fallback: 'Microchip / identificare (Legea 258/2013)' },
  insurance: { key: 'petDetail.oug_insurance', fallback: 'Asigurare de răspundere civilă' },
  sign: { key: 'petDetail.oug_sign', fallback: 'Afiș „Atenție câine" la poartă / ușa casei' },
  sterilized: { key: 'petDetail.oug_sterilized', fallback: 'Animal sterilizat' },
};

/** Card cadrul legal OUG 55/2002 — afișat doar pentru câini încadrați */
function Oug50ProfileCard({ pet }: { pet: Pet }) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const detected = detectOug50Category(pet.breed);
  const category = (pet.oug50_category === 1 || detected === 1) ? 1 : 2;
  const compliance = oug50Compliance(
    {
      oug50_owner_18: pet.oug50_owner_18,
      oug50_registration: pet.oug50_registration,
      oug50_microchip: pet.oug50_microchip,
      oug50_insurance: pet.oug50_insurance,
      oug50_sign: pet.oug50_sign,
      oug50_sterilized: pet.oug50_sterilized,
    },
    category
  );
  const pct = compliance.total > 0 ? Math.round((compliance.done / compliance.total) * 100) : 0;

  return (
    <View
      style={{
        marginTop: theme.spacing.md,
        borderRadius: theme.radius.lg,
        borderWidth: 1.5,
        borderColor: compliance.complete ? theme.colors.success : theme.colors.warning,
        backgroundColor: theme.colors.surface,
        padding: theme.spacing.lg,
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold, flex: 1 }}>
          {t('petDetail.oug_title', '⚠️ Rasă periculoasă — Cat. {{category}}', { category })}
        </Text>
      </View>
      <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm }}>
        {category === 1 ? t('petDetail.oug_cat1', 'Categoria I — câini de luptă / atac') : t('petDetail.oug_cat2', 'Categoria II — câini agresivi')}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: compliance.complete ? theme.colors.success : theme.colors.warning }} />
        </View>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
          {compliance.complete
            ? t('petDetail.oug_compliant', '✅ Conform — toate cerințele sunt bifate')
            : t('petDetail.oug_progress', '{{done}} din {{total}} îndeplinite', { done: compliance.done, total: compliance.total })}
        </Text>
      </View>

      {oug50ChecklistActions(category).map((id) => {
        const done = pet[OUG50_ACTION_COLUMN[id]] === true;
        return (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <Text style={{ fontSize: 14 }}>{done ? '✅' : '⬜'}</Text>
            <Text style={{ color: done ? theme.colors.text : theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, flex: 1 }}>
              {t(OUG_ACTION_I18N[id].key, OUG_ACTION_I18N[id].fallback)}
            </Text>
          </View>
        );
      })}

      <View style={[styles.ougInfoBox, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Text style={{ fontSize: 13 }}>🚨</Text>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXs, flex: 1 }}>
            {t('petDetail.oug_publicSpaces', 'În spații publice: lesă scurtă + botniță')}
          </Text>
        </View>
        {category === 1 && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <Text style={{ fontSize: 13 }}>🚫</Text>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXs, flex: 1 }}>
              {t('petDetail.oug_accessBanned', 'Acces interzis: localuri publice, transport în comun, piețe')}
            </Text>
          </View>
        )}
      </View>

      <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
        {t('petDetail.oug_disclaimer', 'ℹ️ Informații orientative — verifică legislația actualizată (OUG 55/2002, Legea 258/2013) și normele locale.')}
      </Text>
    </View>
  );
}

export default function PetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const t = useTranslation().t;
  const router = useRouter();
  const pet = usePet(id);
  const medical = useMedicalRecords(id);
  const weight = useWeightLogs(id);
  const createRecord = useCreateMedicalRecord();
  const updateRecord = useUpdateMedicalRecord();
  const deleteRecord = useDeleteMedicalRecord();
  const addWeight = useAddWeightLog();

  const [showAddMedical, setShowAddMedical] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [showAddWeight, setShowAddWeight] = useState(false);

  const age = pet.data ? calcAge(pet.data.birth_date) : null;
  const lastWeight = weight.data?.[weight.data.length - 1];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <Stack.Screen options={{ title: pet.data?.name ?? t('care.petFallbackLabel', 'Animal') }} />
      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl , maxWidth: 720, width: '100%', alignSelf: 'center' }}
        refreshControl={
          <RefreshControl
            refreshing={pet.isRefetching || medical.isRefetching}
            onRefresh={() => { pet.refetch(); medical.refetch(); weight.refetch(); }}
            colors={[theme.colors.primary]} tintColor={theme.colors.primary}
          />
        }
      >
        <StateView loading={pet.isLoading} error={pet.error?.message}>
          {pet.data && (
            <>
              {/* Header animal */}
              <Card padded={false} style={{ overflow: 'hidden' }}>
                {pet.data.photo_url ? (
                  <Image source={{ uri: pet.data.photo_url }} style={{ width: '100%', height: 220 }} contentFit="cover" />
                ) : (
                  <View style={[styles.photoPlaceholder, { backgroundColor: theme.colors.surfaceAlt }]}>
                    <Text style={{ fontSize: 80 }}>{SPECIES_EMOJI[pet.data.species]}</Text>
                  </View>
                )}
                <View style={{ padding: theme.spacing.lg }}>
                  <View style={styles.row}>
                    <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSize2xl, fontFamily: theme.typography.fontFamilyBold, flex: 1 }}>
                      {pet.data.name}
                    </Text>
                    <Text style={{ fontSize: 32 }}>{SPECIES_EMOJI[pet.data.species]}</Text>
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeMd }}>
                    {pet.data.breed ? `${pet.data.breed} · ` : ''}{age?.label ?? t('pets.ageUnknown', 'Vârstă necunoscută')}
                  </Text>
                  <View style={[styles.row, { marginTop: theme.spacing.sm }]}>
                    <View style={[styles.chip, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ color: theme.colors.primaryDark, fontSize: theme.typography.fontSizeXs, fontWeight: '600' }}>
                        {SPECIES_LABELS[pet.data.sex]}
                      </Text>
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm, marginLeft: 'auto' }}>
                      {t('petDetail.bornLabel', 'Născut: {{date}}', { date: formatDateRO(pet.data.birth_date) })}
                    </Text>
                  </View>
                  {pet.data.notes && (
                    <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, marginTop: theme.spacing.md, lineHeight: 20 }}>
                      {pet.data.notes}
                    </Text>
                  )}
                  {/* Pedigree (câini & pisici) */}
                  {pet.data.pedigree_registered && (
                    <View style={[styles.pedigreeRow, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border, marginTop: theme.spacing.md }]}>
                      <Text style={{ fontSize: 16 }}>📜</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXs, fontFamily: theme.typography.fontFamilyBold }}>
                          Pedigree
                          {pet.data.pedigree_registry ? ` · ${pet.data.pedigree_registry}` : ''}
                        </Text>
                        {pet.data.pedigree_number ? (
                          <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
                            {pet.data.pedigree_number}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  )}
                </View>
              </Card>

              {/* Cadrul legal OUG 55/2002 — doar câini încadrați */}
              {pet.data.species === 'Câine' &&
                (pet.data.dangerous_breed || detectOug50Category(pet.data.breed) > 0) && (
                  <Oug50ProfileCard pet={pet.data} />
                )}

              {/* Acțiuni rapide */}
              <View style={[styles.row, { gap: 8, marginTop: theme.spacing.md }]}>
                <Button title={t('petDetail.editBtn', '✏️ Editează')} variant="outline" onPress={() => router.push(`/animale/${id}/edit`)} style={{ flex: 1 }} />
                <Button title={t('petDetail.weightBtn', '⚖️ Greutate')} variant="outline" onPress={() => router.push(`/animale/${id}/greutate`)} style={{ flex: 1 }} />
              </View>

              {/* Card greutate actuală — apăsabil, deschide istoricul (arăta ca un card interactiv dar nu naviga nicăieri) */}
              {lastWeight && (
                <Pressable onPress={() => router.push(`/animale/${id}/greutate`)}>
                  <Card style={{ marginTop: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.weightIcon, { backgroundColor: theme.colors.primaryLight }]}>
                      <Text style={{ fontSize: 28 }}>⚖️</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }}>{t('pets.lastWeight', 'Ultima cântărire')}</Text>
                      <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXl, fontFamily: theme.typography.fontFamilyBold }}>
                        {lastWeight.weight_kg} kg
                      </Text>
                      <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
                        {formatDateRO(lastWeight.logged_at)}
                      </Text>
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 18 }}>›</Text>
                  </Card>
                </Pressable>
              )}

              {/* Secțiune medicală */}
              <View style={[styles.sectionHeader, { marginTop: theme.spacing.lg }]}>
                <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeLg, fontFamily: theme.typography.fontFamilyBold }}>
                  {t('pets.medicalRecord', 'Fișă medicală')}
                </Text>
                <Button title={`+ ${t('app.add', 'Adaugă')}`} size="sm" variant="ghost" onPress={() => setShowAddMedical(true)} />
              </View>

              <StateView
                loading={medical.isLoading}
                error={medical.error?.message}
                empty={medical.data?.length === 0}
                emptyText={t('petDetail.noMedicalRecords', 'Nu există înregistrări medicale. Apasă pe „+ Adaugă" pentru a crea prima.')}
              >
                {medical.data?.map((r) => (
                  <MedicalRecordItem
                    key={r.id}
                    record={r}
                    onEdit={(record) => setEditingRecord(record)}
                    onDelete={(rid) => {
                      Alert.alert(t('petDetail.deleteTitle', 'Ștergere'), t('pets.deleteConfirm', 'Sigur ștergi această înregistrare?'), [
                        { text: t('app.cancel', 'Anulează'), style: 'cancel' },
                        { text: t('app.delete', 'Șterge'), style: 'destructive', onPress: () => deleteRecord.mutate(rid) },
                      ]);
                    }}
                  />
                ))}
              </StateView>

              {/* Chart greutate */}
              <View style={[styles.sectionHeader, { marginTop: theme.spacing.lg }]}>
                <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeLg, fontFamily: theme.typography.fontFamilyBold }}>
                  {t('pets.weightEvolution', 'Evoluție greutate')}
                </Text>
              </View>
              <WeightChart logs={weight.data ?? []} />
            </>
          )}
        </StateView>
      </ScrollView>

      {/* Modal adăugare/editare înregistrare medicală */}
      <AddMedicalModal
        visible={showAddMedical || !!editingRecord}
        initial={editingRecord}
        onClose={() => { setShowAddMedical(false); setEditingRecord(null); }}
        petId={id}
        onSubmit={async (input) => {
          if (editingRecord) {
            await updateRecord.mutateAsync({ id: editingRecord.id, input });
          } else {
            await createRecord.mutateAsync({ ...input, pet_id: id });
          }
          setShowAddMedical(false);
          setEditingRecord(null);
        }}
      />

      {/* Modal adăugare greutate */}
      <AddWeightModal
        visible={showAddWeight}
        onClose={() => setShowAddWeight(false)}
        onSubmit={async (weight_kg, logged_at, notes) => {
          await addWeight.mutateAsync({ pet_id: id, weight_kg, logged_at, notes });
          setShowAddWeight(false);
        }}
      />
    </SafeAreaView>
  );
}

function AddMedicalModal({ visible, initial, onClose, petId, onSubmit }: {
  visible: boolean;
  initial?: MedicalRecord | null;
  onClose: () => void;
  petId: string;
  onSubmit: (input: { type: MedicalType; title: string; record_date: string; next_due_date: string | null; notes: string | null }) => Promise<void>;
}) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const isEditing = !!initial;
  const [type, setType] = useState<MedicalType>(initial?.type ?? 'vaccination');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [recordDate, setRecordDate] = useState(initial?.record_date ?? toDateInput());
  const [dueDate, setDueDate] = useState(initial?.next_due_date ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  // Resincronizam formularul de fiecare data cand se deschide pe o alta inregistrare
  // (sau pe modul "adaugare") — altfel ramane cu valorile editarii anterioare.
  React.useEffect(() => {
    if (!visible) return;
    setType(initial?.type ?? 'vaccination');
    setTitle(initial?.title ?? '');
    setRecordDate(initial?.record_date ?? toDateInput());
    setDueDate(initial?.next_due_date ?? '');
    setNotes(initial?.notes ?? '');
  }, [visible, initial]);

  async function submit() {
    if (!title.trim()) { Alert.alert(t('petDetail.missingTitle', 'Lipsă'), t('pets.titleRequired', 'Titlul este obligatoriu.')); return; }
    setBusy(true);
    try {
      await onSubmit({ type, title: title.trim(), record_date: recordDate, next_due_date: dueDate || null, notes: notes.trim() || null });
      if (!isEditing) { setTitle(''); setNotes(''); setDueDate(''); setRecordDate(toDateInput()); }
    } catch (e: any) {
      Alert.alert(t('app.error', 'Eroare'), e?.message ?? t('app.retry', 'Încearcă din nou'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Card style={{ margin: 16, maxHeight: '90%' }}>
          <ScrollView>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXl, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.md }}>
              {isEditing ? t('petDetail.editRecordTitle', 'Editează înregistrarea') : t('petDetail.newRecordTitle', 'Înregistrare medicală')}
            </Text>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeSm, fontFamily: theme.typography.fontFamilyMedium, marginBottom: theme.spacing.xs }}>{t('pets.type', 'Tip')} *</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: theme.spacing.md }}>
              {MEDICAL_TYPE_OPTIONS.map((tp) => (
                <Button key={tp} title={MEDICAL_TYPE_LABELS[tp]} size="sm" variant={type === tp ? 'primary' : 'outline'} onPress={() => setType(tp)} />
              ))}
            </View>
            <Input label={`${t('pets.title', 'Titlu')} *`} value={title} onChangeText={setTitle} placeholder={t('petDetail.titlePlaceholderExample', 'Vaccin rabie')} />
            <Input label={t('petDetail.eventDateLabel', 'Data eveniment (YYYY-MM-DD)')} value={recordDate} onChangeText={setRecordDate} placeholder={toDateInput()} />
            <Input label={t('petDetail.dueDateOptionalLabel', 'Scadență (opțional, YYYY-MM-DD)')} value={dueDate} onChangeText={setDueDate} placeholder="2027-10-26" />
            <Input label={t('pets.notes', 'Note')} value={notes} onChangeText={setNotes} placeholder={t('petDetail.notesPlaceholderMedical', 'Doza, veterinarul, reacții...')} multiline numberOfLines={3} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: theme.spacing.md }}>
              <Button title={t('app.cancel', 'Anulează')} variant="ghost" onPress={onClose} style={{ flex: 1 }} />
              <Button title={isEditing ? t('profile.save', 'Salvează modificările') : t('app.save', 'Salvează')} onPress={submit} loading={busy} style={{ flex: 1 }} />
            </View>
          </ScrollView>
        </Card>
      </View>
    </Modal>
  );
}

function AddWeightModal({ visible, onClose, onSubmit }: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (weight_kg: number, logged_at: string, notes: string | null) => Promise<void>;
}) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(toDateInput());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const w = parseFloat(weight.replace(',', '.'));
    if (!w || w <= 0) { Alert.alert(t('pets.invalidWeight', 'Greutate invalidă'), t('petDetail.invalidWeightBody', 'Introdu o valoare validă în kg')); return; }
    setBusy(true);
    try {
      await onSubmit(w, date, notes.trim() || null);
      setWeight(''); setNotes(''); setDate(toDateInput());
    } catch (e: any) {
      Alert.alert(t('app.error', 'Eroare'), e?.message ?? t('app.retry', 'Încearcă din nou'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Card style={{ margin: 16 }}>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXl, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.md }}>
            {t('petDetail.weighInTitle', 'Cântărire')}
          </Text>
          <Input label={`${t('pets.weightKg', 'Greutate (kg)')} *`} value={weight} onChangeText={setWeight} placeholder="12.5" keyboardType="decimal-pad" />
          <Input label={t('pets.dateFormatLabel', 'Data (YYYY-MM-DD)')} value={date} onChangeText={setDate} placeholder={toDateInput()} />
          <Input label={t('pets.notes', 'Note')} value={notes} onChangeText={setNotes} placeholder={t('petDetail.weightNotesPlaceholder', 'La veterinar, dimineața...')} multiline numberOfLines={2} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: theme.spacing.md }}>
            <Button title={t('app.cancel', 'Anulează')} variant="ghost" onPress={onClose} style={{ flex: 1 }} />
            <Button title={t('app.save', 'Salvează')} onPress={submit} loading={busy} style={{ flex: 1 }} />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  photoPlaceholder: { width: '100%', height: 220, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  weightIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
  pedigreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', flex: 1 },
  ougInfoBox: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 6 },
});
