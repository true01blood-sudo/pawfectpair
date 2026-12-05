import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../theme-provider';
import { Card } from '../ui/Card';
import { MEDICAL_TYPE_LABELS, MEDICAL_TYPE_EMOJI, formatDateRO, daysUntil } from '@pawfectpair/shared';
import type { MedicalRecord } from '@pawfectpair/shared';

interface MedicalRecordItemProps {
  record: MedicalRecord;
  onEdit?: (record: MedicalRecord) => void;
  onDelete?: (id: string) => void;
}

export function MedicalRecordItem({ record, onEdit, onDelete }: MedicalRecordItemProps) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const days = record.next_due_date ? daysUntil(record.next_due_date) : null;
  const upcoming = days !== null && days >= 0 && days <= 30;
  const overdue = days !== null && days < 0;

  return (
    <Card style={{ marginBottom: theme.spacing.sm }}>
      <View style={[styles.row, { gap: theme.spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: theme.colors.primaryLight }]}>
          <Text style={{ fontSize: 22 }}>{MEDICAL_TYPE_EMOJI[record.type]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold }} numberOfLines={1}>
            {record.title}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }}>
            {MEDICAL_TYPE_LABELS[record.type]} · {formatDateRO(record.record_date)}
          </Text>
          {record.next_due_date && (
            <View style={[styles.chip, {
              backgroundColor: overdue ? theme.colors.danger : upcoming ? theme.colors.accent : theme.colors.surfaceAlt,
              alignSelf: 'flex-start', marginTop: theme.spacing.xs,
            }]}>
              <Text style={{
                color: overdue || upcoming ? theme.colors.textInverse : theme.colors.textMuted,
                fontSize: theme.typography.fontSizeXs, fontFamily: theme.typography.fontFamilyMedium,
              }}>
                {overdue ? t('pets.dueExpiredDays', 'Scadență expirată ({{days}} zile)', { days: Math.abs(days!) }) :
                 days === 0 ? t('pets.dueToday', 'Scadență astăzi') :
                 days! < 30 ? t('pets.dueInDays', 'Scadență în {{days}} zile', { days }) :
                 t('pets.dueOn', 'Scadență: {{date}}', { date: formatDateRO(record.next_due_date) })}
              </Text>
            </View>
          )}
          {record.notes && (
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm, marginTop: theme.spacing.xs }} numberOfLines={2}>
              {record.notes}
            </Text>
          )}
        </View>
        <View style={{ gap: theme.spacing.sm, alignItems: 'center' }}>
          {onEdit && (
            <Pressable onPress={() => onEdit(record)} hitSlop={8}>
              <Text style={{ fontSize: theme.typography.fontSizeMd }}>✏️</Text>
            </Pressable>
          )}
          {onDelete && (
            <Pressable onPress={() => onDelete(record.id)} hitSlop={8}>
              <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizeLg }}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
});
