/**
 * Ecran Adaugă animal nou.
 */
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../components/theme-provider';
import { PetForm } from '../../components/pet';
import { useCreatePet } from '../../hooks';

export default function NouAnimalScreen() {
  const t = useTranslation().t;
  const theme = useAppTheme();
  const create = useCreatePet();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <Stack.Screen options={{ title: t('myPets.addPet', 'Adaugă animal') }} />
      <PetForm
        submitLabel={t('myPets.addPet', 'Adaugă animal')}
        onSubmit={async (input) => {
          await create.mutateAsync(input);
        }}
      />
    </SafeAreaView>
  );
}
