/**
 * Hook-uri de autentificare.
 * Toate acțiunile folosesc clientul Supabase și sincronizează store-ul Zustand.
 */
import { useCallback } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { GoogleSignin, isErrorWithCode, isCancelledResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { supabase } from '../lib/supabase/client';
import { useAuthStore } from '../store/auth.store';
import { secureStorage, STORAGE_KEYS } from '../lib/storage';
import { MAX_LOGIN_ATTEMPTS, LOCKOUT_DURATION_MS } from '@pawfectpair/shared';
import type { z } from 'zod';
import type { LoginSchema, RegisterSchema, ResetPasswordSchema } from '@pawfectpair/shared';

/** Tipurile de input derivate din schemele Zod (schemă = value, nu type!) */
export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export function useAuth() {
  const { session, user, loading, signOut } = useAuthStore();

  const isLockedOut = useCallback(async () => {
    const until = await secureStorage.getItem(STORAGE_KEYS.lockoutUntil);
    if (!until) return false;
    if (Date.now() < Number(until)) return true;
    await secureStorage.removeItem(STORAGE_KEYS.lockoutUntil);
    await secureStorage.removeItem(STORAGE_KEYS.failedAttempts);
    return false;
  }, []);

  const registerFailedAttempt = useCallback(async () => {
    const count = Number((await secureStorage.getItem(STORAGE_KEYS.failedAttempts)) ?? '0') + 1;
    await secureStorage.setItem(STORAGE_KEYS.failedAttempts, String(count));
    if (count >= MAX_LOGIN_ATTEMPTS) {
      await secureStorage.setItem(
        STORAGE_KEYS.lockoutUntil,
        String(Date.now() + LOCKOUT_DURATION_MS)
      );
      return true;
    }
    return false;
  }, []);

  const resetAttempts = useCallback(async () => {
    await secureStorage.removeItem(STORAGE_KEYS.failedAttempts);
    await secureStorage.removeItem(STORAGE_KEYS.lockoutUntil);
  }, []);

  const signInWithEmail = useCallback(
    async (input: LoginInput) => {
      if (await isLockedOut()) {
        throw new Error('Prea multe încercări. Reîncearcă în 5 minute.');
      }
      const { error } = await supabase.auth.signInWithPassword(input);
      if (error) {
        await registerFailedAttempt();
        throw error;
      }
      await resetAttempts();
    },
    [isLockedOut, registerFailedAttempt, resetAttempts]
  );

  const signUpWithEmail = useCallback(async (input: RegisterInput) => {
    const { error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: { full_name: input.full_name },
        emailRedirectTo: 'pawfectpair://auth/callback',
      },
    });
    if (error) throw error;
  }, []);

  const signInWithOAuth = useCallback(
    async (provider: 'facebook' | 'apple') => {
      const redirectTo = 'pawfectpair://auth/callback';

      // supabase-js nu deschide singur un browser pe React Native (doar pe
      // web redirecționează window-ul) — trebuie deschis manual URL-ul
      // returnat și finalizată sesiunea din deep link-ul de revenire.
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('Nu am primit link-ul de autentificare.');

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) return; // anulat de user — nu e eroare

      const { queryParams } = Linking.parse(result.url);
      const code = typeof queryParams?.code === 'string' ? queryParams.code : undefined;
      if (!code) {
        // Expune eroarea reală întoarsă de Supabase/provider (ex: provider
        // dezactivat, scope invalid) în loc de mesajul generic — altfel
        // cauza exactă e invizibilă în Alert-ul din login.tsx.
        const providerError = queryParams?.error_description ?? queryParams?.error;
        throw new Error(
          typeof providerError === 'string' ? providerError : 'Autentificarea nu s-a finalizat corect.'
        );
      }

      // Pe Android, acelasi deep link (pawfectpair://auth/callback?code=...)
      // ajunge uneori si la ruta app/auth/callback.tsx (navigatie directa),
      // nu doar la promisiunea openAuthSessionAsync de mai sus — ambele
      // incearca exchangeCodeForSession() cu acelasi cod, care e de unica
      // folosinta. Oricare ruleaza prima reuseste; a doua primeste
      // "invalid flow state, no valid flow state found" de la Supabase,
      // desi userul e deja autentificat. Verificam sesiunea inainte si,
      // daca exchange-ul esueaza, din nou dupa — ca sa nu aratam o eroare
      // falsa cand autentificarea a reusit deja prin celalalt traseu.
      const { data: existing } = await supabase.auth.getSession();
      if (existing.session) return;

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const { data: afterRace } = await supabase.auth.getSession();
        if (afterRace.session) return;
        throw exchangeError;
      }
    },
    []
  );

  /**
   * Login nativ cu Google — fereastra nativă "Alege un cont", fără niciun
   * browser/URL vizibil (spre deosebire de signInWithOAuth de mai sus, care
   * deschide un browser pe domeniul Supabase înainte de Google). Schimbă
   * idToken-ul primit de la Google direct cu Supabase, fără pasul de redirect.
   */
  const signInWithGoogleNative = useCallback(async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();
      if (isCancelledResponse(response)) return; // anulat de user — nu e eroare

      const idToken = response.data.idToken;
      if (!idToken) throw new Error('Google nu a returnat un token valid.');

      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (error) throw error;
    } catch (e) {
      if (isErrorWithCode(e)) {
        if (e.code === statusCodes.IN_PROGRESS) return; // altă cerere deja în curs
        if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          throw new Error('Google Play Services nu e disponibil pe acest dispozitiv.');
        }
      }
      throw e;
    }
  }, []);

  const resetPassword = useCallback(async (input: ResetPasswordInput) => {
    const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
      redirectTo: 'pawfectpair://auth/reset',
    });
    if (error) throw error;
  }, []);

  return {
    session,
    user,
    loading,
    isAuthenticated: !!session,
    signInWithEmail,
    signUpWithEmail,
    signInWithOAuth,
    signInWithGoogleNative,
    resetPassword,
    signOut,
  };
}
