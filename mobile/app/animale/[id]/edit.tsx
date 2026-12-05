/**
 * Editare profil animal — reutilizează PetForm.
 */
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../components/theme-provider';
import { PetForm } from '../../../components/pet';
import { usePet, useUpdatePet } from '../../../hooks';

export default function EditPetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTranslation().t;
  const theme = useAppTheme();
  const pet = usePet(id);
  const update = useUpdatePet();

  if (pet.isLoading) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <Stack.Screen options={{ title: pet.data?.name ? t('pets.editWithName', 'Editează {{name}}', { name: pet.data.name }) : t('pets.editPet', 'Editează animalul') }} />
      <PetForm
        initial={pet.data ?? undefined}
        submitLabel={t('profile.save', 'Salvează modificările')}
        onSubmit={async (input) => {
          await update.mutateAsync({ id, patch: input });
        }}
      />
    </SafeAreaView>
  );
}
