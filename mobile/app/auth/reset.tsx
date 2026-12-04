/**
 * Ecran de revenire din linkul de resetare parolă
 * (pawfectpair://auth/reset) — trimis de resetPassword() din useAuth.
 *
 * Fără acest ecran, Expo Router nu avea nicio rută pentru "auth/reset" și
 * afișa "Unmatched Route" la fiecare link de resetare din email, exact ca
 * la bug-ul de confirmare înregistrare (auth/callback).
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../../components/theme-provider';
import { Button, Input, Card } from '../../components/ui';
import { supabase } from '../../lib/supabase/client';

export default function AuthResetScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    token_hash?: string;
    type?: string;
    access_token?: string;
    refresh_token?: string;
  }>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (params.access_token && params.refresh_token) {
          const { error: err } = await supabase.auth.setSession({
            access_token: params.access_token,
            refresh_token: params.refresh_token,
          });
          if (err) throw err;
        } else if (params.token_hash) {
          const { error: err } = await supabase.auth.verifyOtp({
            token_hash: params.token_hash,
            type: 'recovery',
          });
          if (err) throw err;
        } else {
          throw new Error('Link de resetare incomplet sau expirat.');
        }
        setReady(true);
      } catch (e: any) {
        setError(e?.message ?? 'Linkul de resetare nu a putut fi procesat.');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit() {
    if (password.length < 8) {
      Alert.alert('Parolă prea scurtă', 'Parola trebuie să aibă cel puțin 8 caractere.');
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      Alert.alert('Parolă actualizată', 'Te poți autentifica acum cu noua parolă.');
      router.replace('/');
    } catch (e: any) {
      Alert.alert('Eroare', e?.message ?? 'Încearcă din nou');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: theme.spacing.lg, justifyContent: 'center' }}>
          {error ? (
            <View style={{ alignItems: 'center', gap: 16 }}>
              <Text style={{ fontSize: 40 }}>⚠️</Text>
              <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
                {error}
              </Text>
              <Pressable onPress={() => router.replace('/(auth)/reset-password')}>
                <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>Cere un link nou</Text>
              </Pressable>
            </View>
          ) : !ready ? (
            <View style={{ alignItems: 'center', gap: 16 }}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textMuted }}>Verificăm linkul de resetare...</Text>
            </View>
          ) : (
            <>
              <View style={{ alignItems: 'center', marginBottom: 16, gap: 6 }}>
                <Text style={{ fontSize: 48 }}>🔑</Text>
                <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: 'bold' }}>Parolă nouă</Text>
                <Text style={{ color: theme.colors.textMuted, textAlign: 'center' }}>
                  Alege o parolă nouă pentru contul tău.
                </Text>
              </View>
              <Card>
                <Input
                  label="Parolă nouă"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  secureTextEntry
                />
                <Button title="Salvează parola" onPress={handleSubmit} loading={busy} fullWidth size="lg" />
              </Card>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
