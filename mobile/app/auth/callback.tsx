/**
 * Ecran de revenire din deep link-uri de autentificare
 * (pawfectpair://auth/callback) — confirmare email la înregistrare,
 * magic link, și fallback pentru OAuth dacă browser-ul se închide
 * fără să returneze rezultatul direct în signInWithOAuth().
 *
 * Fără acest ecran, Expo Router nu avea nicio rută pentru "auth/callback"
 * și afișa "Unmatched Route" la fiecare link de confirmare din email.
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../components/theme-provider';
import { supabase } from '../../lib/supabase/client';

export default function AuthCallbackScreen() {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    token_hash?: string;
    type?: string;
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_description?: string;
  }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (params.code) {
          const { error: err } = await supabase.auth.exchangeCodeForSession(params.code);
          if (err) throw err;
        } else if (params.access_token && params.refresh_token) {
          const { error: err } = await supabase.auth.setSession({
            access_token: params.access_token,
            refresh_token: params.refresh_token,
          });
          if (err) throw err;
        } else if (params.token_hash && params.type) {
          const { error: err } = await supabase.auth.verifyOtp({
            token_hash: params.token_hash,
            type: params.type as 'signup' | 'email' | 'email_change' | 'magiclink' | 'invite',
          });
          if (err) throw err;
        } else if (params.error) {
          // Surfacing Supabase's/provider's own error here (în loc de un
          // mesaj generic) — altfel cauza reală (ex: redirect_uri_mismatch,
          // provider dezactivat) rămâne invizibilă la fiecare eșec viitor.
          throw new Error(params.error_description ?? params.error);
        } else {
          throw new Error(t('auth.callbackLinkInvalid', 'Link de confirmare incomplet sau expirat.'));
        }
        router.replace('/');
      } catch (e: any) {
        setError(e?.message ?? t('auth.callbackProcessError', 'Linkul de confirmare nu a putut fi procesat.'));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      {error ? (
        <>
          <Text style={{ fontSize: 40 }}>⚠️</Text>
          <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
            {error}
          </Text>
          <Pressable onPress={() => router.replace('/(auth)/login')}>
            <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>{t('auth.backToLogin', 'Înapoi la autentificare')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textMuted }}>{t('auth.confirmingAccount', 'Confirmăm contul...')}</Text>
        </>
      )}
    </SafeAreaView>
  );
}
