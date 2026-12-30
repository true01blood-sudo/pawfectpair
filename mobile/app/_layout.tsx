/**
 * Root layout — provider-ele globale: i18n, Supabase (importat), QueryClient,
 * ThemeProvider, StatusBar. Redirecționarea auth se face în (auth)/_layout
 * și (tabs)/_layout.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { QUERY_CACHE_CONFIG } from '@pawfectpair/shared';
import { ThemeProvider } from '../components/theme-provider';
import { UpdateRequiredScreen } from '../components/UpdateRequiredScreen';
import { BiometricLockScreen } from '../components/BiometricLockScreen';
import { setupNotifications, registerForPushNotifications } from '../lib/push';
import { checkUpdateRequired, type UpdateGateResult } from '../lib/update-gate';
import { getBiometricLockEnabled, authenticateWithBiometrics } from '../lib/biometric';
import { supabase } from '../lib/supabase/client';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
// Inițializează i18n (important: importat pentru efect lateral)
import '../lib/i18n';
// Config Google Sign-In nativ (importat pentru efect lateral)
import '../lib/googleSignIn';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      ...QUERY_CACHE_CONFIG,
      networkMode: 'offlineFirst',
    },
  },
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const [updateGate, setUpdateGate] = useState<UpdateGateResult | null>(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [unlockFailed, setUnlockFailed] = useState(false);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    checkUpdateRequired().then(setUpdateGate);
  }, []);

  async function tryUnlock() {
    setUnlockFailed(false);
    const ok = await authenticateWithBiometrics();
    if (ok) {
      setLocked(false);
    } else {
      setLocked(true);
      setUnlockFailed(true);
    }
  }

  // La pornire: dacă userul a activat blocarea din Profil, cere biometria
  // înainte de a arăta orice ecran.
  useEffect(() => {
    getBiometricLockEnabled().then((enabled) => {
      setBiometricEnabled(enabled);
      if (enabled) {
        setLocked(true);
        tryUnlock();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La revenirea din background: re-blochează, ca un ecran de lock real.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && next === 'active' && biometricEnabled) {
        setLocked(true);
        tryUnlock();
      }
      appState.current = next;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biometricEnabled]);

  useEffect(() => {
    setupNotifications();

    // Înregistrează token push la fiecare login (email, OAuth, restore sesiune)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
          registerForPushNotifications(session.user.id).catch(console.error);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <StatusBar style="auto" />
            {updateGate?.required ? (
              <UpdateRequiredScreen message={updateGate.message} storeUrl={updateGate.storeUrl} />
            ) : locked ? (
              <BiometricLockScreen onRetry={tryUnlock} failed={unlockFailed} />
            ) : (
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="animale" />
                <Stack.Screen name="modul" />
                <Stack.Screen name="setari" />
              </Stack>
            )}
          </ThemeProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
