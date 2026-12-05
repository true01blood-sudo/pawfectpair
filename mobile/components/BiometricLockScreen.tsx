import React from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from './theme-provider';

type Props = {
  onRetry: () => void;
  failed: boolean;
};

export function BiometricLockScreen({ onRetry, failed }: Props) {
  const theme = useAppTheme();
  const t = useTranslation().t;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <Text style={{ fontSize: 56, marginBottom: 16 }}>🔒</Text>
        <Text style={{ fontSize: 20, fontWeight: '700', color: theme.colors.text, textAlign: 'center', marginBottom: 10 }}>
          {t('security.lockedTitle', 'Aplicație blocată')}
        </Text>
        <Text style={{ fontSize: 14, color: theme.colors.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>
          {failed
            ? t('security.lockedBodyFailed', 'Nu te-am putut verifica. Încearcă din nou.')
            : t('security.lockedBodyPrompt', 'Deblochează cu amprenta sau Face ID ca să continui.')}
        </Text>
        <Pressable
          onPress={onRetry}
          style={{ backgroundColor: theme.colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 }}
        >
          <Text style={{ color: theme.colors.textInverse, fontWeight: '700', fontSize: 15 }}>{t('security.unlockBtn', 'Deblochează')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
