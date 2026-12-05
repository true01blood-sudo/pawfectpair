/**
 * Ecran detaliu trainer — profil real (edu_trainers), cu acțiuni reale
 * de contact (apel, share) și cerere de sesiune reală (trainer_bookings).
 */
import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { TRAINER_SPECIALTY_EMOJI } from '@pawfectpair/shared';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../components/theme-provider';
import { StateView, Button } from '../../../components/ui';
import { useTrainerDetail } from '../../../hooks/useVetDetail';
import { useMyPets } from '../../../hooks';
import { useAuthStore } from '../../../store/auth.store';

export default function TrainerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const t = useTranslation().t;
  const router = useRouter();
  const s = theme.colors;
  const sp = theme.spacing;

  const trainerQ = useTrainerDetail(id);
  const trainer = trainerQ.data;
  const user = useAuthStore((st) => st.user);
  const myPets = useMyPets();

  if (trainerQ.isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: s.background }} edges={['bottom']}>
        <StateView loading />
      </SafeAreaView>
    );
  }

  if (!trainer) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: s.background }} edges={['bottom']}>
        <StateView empty emoji="🎓" title={t('trainerDetail.notFoundTitle', 'Trainer negăsit')} description={t('trainerDetail.notFoundDesc', 'Acest profil nu mai există sau a fost șters.')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: s.background }} edges={['bottom']}>
      <Stack.Screen options={{ title: trainer.display_name }} />
      <ScrollView contentContainerStyle={{ padding: sp.lg, paddingBottom: sp.xxl }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginTop: sp.sm }}>
          {trainer.photo_url ? (
            <Image source={{ uri: trainer.photo_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, { backgroundColor: s.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="person" size={44} color={s.primary} />
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <Text style={{ color: s.text, fontSize: 20, fontFamily: theme.typography.fontFamilyBold }}>{trainer.display_name}</Text>
            {trainer.verified && <Ionicons name="checkmark-circle" size={18} color={s.primary} />}
          </View>
          {trainer.city && (
            <Text style={{ color: s.textMuted, fontSize: 13, marginTop: 2 }}>📍 {trainer.city}</Text>
          )}
          <Text style={{ color: s.textMuted, fontSize: 13, marginTop: 2 }}>
            {trainer.experience_years} {trainer.experience_years === 1 ? t('trainerDetail.experienceYear', 'an') : t('trainerDetail.experienceYears', 'ani')} {t('trainerDetail.experienceSuffix', 'experiență')}
          </Text>
          {trainer.price_range && (
            <Text style={{ color: s.primary, fontSize: 15, fontFamily: theme.typography.fontFamilyBold, marginTop: 6 }}>
              {trainer.price_range}
            </Text>
          )}
        </View>

        {trainer.specialties.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: sp.md }}>
            {trainer.specialties.map((spec) => (
              <View key={spec} style={[styles.badge, { borderColor: s.border, backgroundColor: s.surface }]}>
                <Text style={{ fontSize: 13 }}>{TRAINER_SPECIALTY_EMOJI[spec] ?? '📌'}</Text>
                <Text style={{ color: s.text, fontSize: 12, fontFamily: theme.typography.fontFamilyMedium }}>{spec}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.sectionCard, { backgroundColor: s.surface, borderColor: s.border, marginTop: sp.lg }]}>
          <Text style={{ color: s.text, fontSize: 14, fontFamily: theme.typography.fontFamilySemibold, marginBottom: 8 }}>
            {t('trainerDetail.aboutPrefix', 'Despre {{name}}', { name: trainer.display_name })}
          </Text>
          <Text style={{ color: trainer.bio ? s.text : s.textMuted, fontSize: 14, lineHeight: 20 }}>
            {trainer.bio || t('trainerDetail.noBio', 'Acest trainer nu a adăugat încă o descriere.')}
          </Text>
        </View>

        <View style={[styles.sectionCard, { backgroundColor: s.surface, borderColor: s.border, marginTop: sp.md }]}>
          <Text style={{ color: s.text, fontSize: 15, fontFamily: theme.typography.fontFamilyBold, marginBottom: 8 }}>
            {t('trainerDetail.requestSession', 'Cere o sesiune')}
          </Text>
          {!user ? (
            <Text style={{ color: s.textMuted, fontSize: 13 }}>{t('trainerDetail.loginToRequest', 'Autentifică-te pentru a cere o sesiune.')}</Text>
          ) : (myPets.data?.length ?? 0) === 0 ? (
            <Text style={{ color: s.textMuted, fontSize: 13 }}>
              {t('trainerDetail.noPetsYet', 'Nu ai încă niciun animal adăugat. Adaugă unul din Animalele mele.')}
            </Text>
          ) : (
            <Button title={t('trainerDetail.chooseAnimalAndTime', 'Alege animalul și ora →')} onPress={() => router.push(`/antrenori/${id}/rezerva` as any)} />
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: sp.md }}>
          {trainer.phone && (
            <Button
              title={t('trainerDetail.call', '📞 Sună')}
              variant="outline"
              onPress={() => Linking.openURL(`tel:${trainer.phone}`)}
              style={{ flex: 1 }}
            />
          )}
          <Button
            title={t('trainerDetail.share', 'Distribuie')}
            variant="outline"
            onPress={() =>
              Share.share({
                message: t('trainerDetail.shareMessage', '{{name}} — trainer{{cityPart}} pe Pet Care.', {
                  name: trainer.display_name,
                  cityPart: trainer.city ? t('trainerDetail.shareCityPart', ' în {{city}}', { city: trainer.city }) : '',
                }),
              }).catch(() => {})
            }
            style={{ flex: 1 }}
          />
        </View>

        {!trainer.phone && (
          <Text style={{ color: s.textMuted, fontSize: 12, textAlign: 'center', marginTop: sp.sm }}>
            {t('trainerDetail.noPhone', 'Acest trainer nu a adăugat încă un număr de contact.')}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 96, height: 96, borderRadius: 48 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6,
  },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 14 },
});
