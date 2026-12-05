/**
 * Layout grupa (tabs) — 6 tab-uri conform structurii documentului:
 * Acasă | Explorează | Îngrijire | Cercuri | Animalele mele | Cont
 *
 * Tab-uri ascunse (accesibile prin router.push, fără href în tab bar):
 *   - petmatch  (accesibil din Acasă și profil animal)
 *   - module    (accesibil din Explorează)
 *   - comunitate (chat-ul existent, accesibil din Cercuri)
 *   - harta     (wrapat în Explorează)
 */
import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/auth.store';
import { useAppTheme } from '../../components/theme-provider';

export default function TabsLayout() {
  const t = useTranslation().t;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
  const loading = useAuthStore((s) => s.loading);

  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  const bottomPad = Math.max(insets.bottom, 16);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingBottom: bottomPad,
          paddingTop: 8,
          height: 60 + bottomPad,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          fontFamily: 'PlusJakartaSans_600SemiBold',
          marginTop: 2,
        },
      }}
    >
      {/* ── Tab 1: Home ── */}
      <Tabs.Screen
        name="index"
        options={{
          title: t('nav.home', 'Acasă'),
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} />,
        }}
      />
      {/* ── Tab 2: Explore ── */}
      <Tabs.Screen
        name="explorare"
        options={{
          title: t('nav.explore', 'Explorează'),
          tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" color={color} size={size} />,
        }}
      />
      {/* ── Tab 3: Care (hub îngrijire) ── */}
      <Tabs.Screen
        name="ingrijire"
        options={{
          title: t('nav.care', 'Îngrijire'),
          tabBarIcon: ({ color, size }) => <Ionicons name="heart-outline" color={color} size={size} />,
        }}
      />
      {/* ── Tab 4: Circles (comunitate) ── */}
      <Tabs.Screen
        name="cercuri"
        options={{
          title: t('nav.circles', 'Cercuri'),
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} />,
        }}
      />
      {/* ── Tab 5: My Pets ── */}
      <Tabs.Screen
        name="animale_mele"
        options={{
          title: t('nav.myPets', 'Animalele mele'),
          tabBarIcon: ({ color, size }) => <Ionicons name="paw-outline" color={color} size={size} />,
        }}
      />

      {/* ── Tab 6: Account (profil + setări) ── */}
      <Tabs.Screen
        name="profil"
        options={{
          title: t('nav.account', 'Cont'),
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" color={color} size={size} />,
        }}
      />

      {/* ── Ascunse din tab bar (accesibile prin router.push) ── */}
      <Tabs.Screen name="petmatch"   options={{ href: null }} />
      <Tabs.Screen name="module"     options={{ href: null }} />
      <Tabs.Screen name="comunitate" options={{ href: null }} />
      <Tabs.Screen name="harta"      options={{ href: null }} />
    </Tabs>
  );
}
