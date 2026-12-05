import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../theme-provider';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import type { Pet } from '@pawfectpair/shared';
import { SPECIES_EMOJI, SPECIES_LABELS } from '@pawfectpair/shared';
import { calcAge } from '@pawfectpair/shared';
import { truncate } from '@pawfectpair/shared';

interface PetCardProps {
  pet: Pet;
  onPress?: (pet: Pet) => void;
  ownerName?: string | null;
  ownerAvatar?: string | null;
}

export function PetCard({ pet, onPress, ownerName, ownerAvatar }: PetCardProps) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const age = calcAge(pet.birth_date);

  return (
    <Pressable onPress={() => onPress?.(pet)} accessibilityRole="button">
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {pet.photo_url ? (
          <Image
            source={{ uri: pet.photo_url }}
            style={{ width: '100%', height: 160 }}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={[styles.placeholder, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={{ fontSize: 56 }}>{SPECIES_EMOJI[pet.species]}</Text>
          </View>
        )}
        <View style={{ padding: theme.spacing.md }}>
          <View style={styles.row}>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeLg, fontFamily: theme.typography.fontFamilyBold, flex: 1 }} numberOfLines={1}>
              {pet.name}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSizeMd }}>{SPECIES_EMOJI[pet.species]}</Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }}>
            {pet.breed ? `${truncate(pet.breed, 24)} · ` : ''}{age?.label ?? t('pets.ageUnknown', 'Vârstă necunoscută')}
          </Text>
          <View style={[styles.row, { marginTop: theme.spacing.sm }]}>
            <View style={[styles.chip, { backgroundColor: theme.colors.primaryLight }]}>
              <Text style={{ color: theme.colors.primaryDark, fontSize: theme.typography.fontSizeXs, fontFamily: theme.typography.fontFamilyMedium }}>
                {SPECIES_LABELS[pet.sex]}
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, marginLeft: 'auto' }}>
              {pet.species}
            </Text>
          </View>
          {(ownerName || ownerAvatar) && (
            <View style={[styles.row, { marginTop: theme.spacing.sm }]}>
              <Avatar uri={ownerAvatar} name={ownerName} size={20} />
              <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs, marginLeft: theme.spacing.xs }} numberOfLines={1}>
                {ownerName ?? t('pets.ownerFallback', 'Proprietar')}
              </Text>
            </View>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  placeholder: { width: '100%', height: 160, alignItems: 'center', justifyContent: 'center' },
});
