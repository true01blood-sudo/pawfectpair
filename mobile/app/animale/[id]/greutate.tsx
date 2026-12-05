/**
 * Ecran Istoric Greutate — chart + listă + buton adăugare.
 */
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../components/theme-provider';
import { Button, Card, StateView, Input } from '../../../components/ui';
import { WeightChart } from '../../../components/medical';
import { useWeightLogs, useAddWeightLog } from '../../../hooks';
import { formatDateRO, toDateInput } from '@pawfectpair/shared';

export default function GreutateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTranslation().t;
  const theme = useAppTheme();
  const weight = useWeightLogs(id);
  const add = useAddWeightLog();
  const [showAdd, setShowAdd] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <Stack.Screen options={{ title: t('pets.weightEvolution', 'Evoluție greutate') }} />
      <FlatList
        data={[...(weight.data ?? [])].reverse()}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={() => (
          <View style={{ padding: theme.spacing.lg }}>
            <WeightChart logs={weight.data ?? []} />
            <View style={[styles.row, { justifyContent: 'space-between', marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm }]}>
              <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeLg, fontFamily: theme.typography.fontFamilyBold }}>
                {t('pets.weightHistory', 'Istoric cântăriri')}
              </Text>
              <Button title={`+ ${t('app.add', 'Adaugă')}`} size="sm" onPress={() => setShowAdd(true)} />
            </View>
            <StateView
              loading={weight.isLoading}
              error={weight.error?.message}
              empty={weight.data?.length === 0}
              emptyText={t('pets.noWeightLogs', 'Nicio cântărire înregistrată încă.')}
            >
              <></>
            </StateView>
          </View>
        )}
        renderItem={({ item }) => (
          <Card style={{ marginHorizontal: theme.spacing.lg, marginBottom: theme.spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.icon, { backgroundColor: theme.colors.primaryLight }]}>
              <Text style={{ fontSize: 20 }}>⚖️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeLg, fontFamily: theme.typography.fontFamilyBold }}>
                {item.weight_kg} kg
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }}>
                {formatDateRO(item.logged_at)}
              </Text>
              {item.notes && (
                <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, marginTop: 4 }} numberOfLines={2}>
                  {item.notes}
                </Text>
              )}
            </View>
          </Card>
        )}
        ListFooterComponent={() => <View style={{ height: theme.spacing.xxl }} />}
        contentContainerStyle={{ paddingBottom: theme.spacing.lg , maxWidth: 720, width: '100%', alignSelf: 'center' }}
      />

      <AddWeightModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onSubmit={async (w, d, n) => {
          await add.mutateAsync({ pet_id: id, weight_kg: w, logged_at: d, notes: n });
          setShowAdd(false);
        }}
      />
    </SafeAreaView>
  );
}

function AddWeightModal({ visible, onClose, onSubmit }: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (w: number, d: string, n: string | null) => Promise<void>;
}) {
  const t = useTranslation().t;
  const theme = useAppTheme();
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(toDateInput());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const w = parseFloat(weight.replace(',', '.'));
    if (!w || w <= 0) { Alert.alert(t('pets.invalidTitle', 'Invalid'), t('pets.invalidWeight', 'Greutate invalidă')); return; }
    setBusy(true);
    try {
      await onSubmit(w, date, notes.trim() || null);
      setWeight(''); setNotes(''); setDate(toDateInput());
    } catch (e: any) {
      Alert.alert(t('app.error', 'Eroare'), e?.message ?? t('app.retry', 'Reîncearcă'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Card style={{ margin: 16 }}>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXl, fontFamily: theme.typography.fontFamilyBold, marginBottom: theme.spacing.md }}>
            {t('pets.addWeight', 'Cântărire nouă')}
          </Text>
          <Input label={`${t('pets.weightKg', 'Greutate (kg)')} *`} value={weight} onChangeText={setWeight} placeholder="12.5" keyboardType="decimal-pad" />
          <Input label={t('pets.dateFormatLabel', 'Data (YYYY-MM-DD)')} value={date} onChangeText={setDate} placeholder={toDateInput()} />
          <Input label={t('pets.notes', 'Note')} value={notes} onChangeText={setNotes} multiline numberOfLines={2} />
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
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
});
