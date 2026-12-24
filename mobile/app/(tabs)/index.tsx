/**
 * Home — "Your pet people" social feed
 * Design: pawfectpair-design/petcare-android1.png
 */
import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, RefreshControl,
  Image as RNImage, StyleSheet, FlatList, BackHandler, ToastAndroid, Platform, Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../components/theme-provider';
import { Card } from '../../components/ui';
import { useMyPets, useUpcomingRecords, useEduArticles } from '../../hooks';
import { useProfile } from '../../hooks/useProfile';
import { useEvents, useSetEventRsvp, useMyRsvps } from '../../hooks/useEvents';
import { ModulesQuickGrid } from '../../components/module/ModulesQuickGrid';
import { useUnreadNotificationsCount } from '../../hooks/useNotifications';
import { useAuthStore } from '../../store/auth.store';
import { MEDICAL_TYPE_LABELS, hasBasicAccess, hasPremiumAccess } from '@pawfectpair/shared';

const FEED_TABS = ['Following', 'For you', 'Local'] as const;
type FeedTab = typeof FEED_TABS[number];

export default function HomeScreen() {
  const t = useTranslation().t;
  const theme = useAppTheme();
  const router = useRouter();
  const pets = useMyPets();
  const profile = useProfile();
  const session = useAuthStore((s) => s.session);
  const unreadNotifications = useUnreadNotificationsCount();
  const [activeTab, setActiveTab] = useState<FeedTab>('For you');
  const [refreshing, setRefreshing] = useState(false);
  const lastBackPress = useRef(0);

  // Acasă e ecranul rădăcină al tab-urilor — fără asta, back pe Android
  // iese direct din aplicație la prima apăsare. Pattern standard: a doua
  // apăsare în 2s chiar iese.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        const now = Date.now();
        if (now - lastBackPress.current < 2000) {
          return false; // lasă comportamentul implicit (ieșire)
        }
        lastBackPress.current = now;
        ToastAndroid.show(t('home.pressBackAgain', 'Mai apasă o dată pentru a ieși'), ToastAndroid.SHORT);
        return true; // blochează ieșirea la prima apăsare
      });
      return () => sub.remove();
    }, [])
  );

  const firstName = profile.data?.full_name?.split(' ')[0] ?? 'there';
  const activePet = pets.data?.[0];

  const upcoming = useUpcomingRecords();
  const nextReminder = upcoming.data?.[0] ?? null;

  const events = useEvents({});
  const nextEvent = useMemo(() => {
    const now = Date.now();
    return (events.data ?? [])
      .filter((e) => new Date(e.starts_at).getTime() >= now)
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0] ?? null;
  }, [events.data]);
  const myRsvps = useMyRsvps();
  const nextEventRsvp = useMemo(() => {
    if (!nextEvent) return null;
    const match = (myRsvps.data ?? []).find((r) => r.event_id === nextEvent.id);
    return match && match.status !== 'cancelled' ? match.status : null;
  }, [myRsvps.data, nextEvent]);
  const setRsvp = useSetEventRsvp();
  const handleJoinEvent = () => {
    if (!nextEvent) return;
    setRsvp.mutate(
      { event_id: nextEvent.id, status: 'going' },
      {
        onSuccess: () => Alert.alert(t('circles.joinSuccessTitle', 'Te-ai alăturat!'), t('circles.joinSuccessBody', 'Participarea la „{{title}}” a fost confirmată.', { title: nextEvent.title })),
        onError: (e: Error) => Alert.alert(t('circles.joinErrorTitle', 'Nu am putut confirma participarea'), e.message || t('app.retry', 'Reîncearcă')),
      }
    );
  };

  const articles = useEduArticles();
  const latestArticle = articles.data?.[0] ?? null;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([pets.refetch(), profile.refetch(), upcoming.refetch(), events.refetch(), articles.refetch()]);
    setRefreshing(false);
  };

  const s = theme.colors;
  const sp = theme.spacing;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: s.background }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: sp.xxl + 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[s.primary]} tintColor={s.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={[styles.header, { paddingHorizontal: sp.lg, paddingTop: sp.sm }]}>
          <Pressable
            onPress={() => router.push('/(tabs)/harta')}
            style={[styles.locationPill, { backgroundColor: s.surface, borderColor: s.border }]}
          >
            <Ionicons name="location-outline" size={14} color={s.primary} />
            <Text style={{ color: s.text, fontSize: 13, fontFamily: theme.typography.fontFamilySemibold, marginHorizontal: 4 }}>
              {t('home.myLocation', 'Locația mea')}
            </Text>
            <Ionicons name="chevron-down" size={12} color={s.textMuted} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/modul/petsos')}
            style={[styles.iconBtn, { backgroundColor: '#EF4444', borderColor: '#EF4444' }]}
          >
            <Ionicons name="alert-circle" size={22} color="#fff" />
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={() => router.push('/notificari')}
              style={[styles.iconBtn, { backgroundColor: s.surface, borderColor: s.border }]}
            >
              <Ionicons name="notifications-outline" size={20} color={s.text} />
              {(unreadNotifications.data ?? 0) > 0 && (
                <View style={[styles.notifDot, { backgroundColor: '#EF4444', borderColor: s.background }]} />
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/comunitate')}
              style={[styles.iconBtn, { backgroundColor: s.surface, borderColor: s.border }]}
            >
              <Ionicons name="chatbubble-outline" size={20} color={s.text} />
            </Pressable>
          </View>
        </View>

        {/* ── Title ── */}
        <View style={{ paddingHorizontal: sp.lg, marginTop: sp.md }}>
          <Text style={{ color: s.text, fontSize: 28, fontFamily: theme.typography.fontFamilyBold, lineHeight: 34 }}>
            {t('home.heroTitle', 'Comunitatea pasionaților de animale')}
          </Text>
          <Text style={{ color: s.textMuted, fontSize: 14, marginTop: 2 }}>
            {t('home.heroSubtitle', 'Povești locale, evenimente și sfaturi pentru animale mai fericite.')}
          </Text>
        </View>

        {/* ── Planul tău — status + link spre /planuri (plata e doar pe web) ── */}
        <Pressable
          onPress={() => Linking.openURL('https://pawfectpair.app/planuri').catch(() => {})}
          style={{ marginTop: sp.lg, paddingHorizontal: sp.lg }}
        >
          <View style={[styles.planBanner, { backgroundColor: s.surface, borderColor: s.border }]}>
            <View>
              <Text style={{ color: s.textMuted, fontSize: 12 }}>{t('home.yourPlan', 'Planul tău')}</Text>
              <Text style={{ color: s.text, fontSize: 15, fontFamily: theme.typography.fontFamilyBold, marginTop: 1 }}>
                {hasPremiumAccess(profile.data)
                  ? t('home.planPremium', '💎 PetCare+')
                  : hasBasicAccess(profile.data)
                    ? t('home.planBasic', '✨ Basic')
                    : t('home.planFree', '🆓 Gratuit')}
              </Text>
            </View>
            <View style={[styles.planCta, { backgroundColor: s.primary }]}>
              <Text style={{ color: '#fff', fontSize: 12, fontFamily: theme.typography.fontFamilySemibold }}>
                {t('home.viewPlans', 'Vezi planurile')}
              </Text>
            </View>
          </View>
        </Pressable>

        {/* ── Toate modulele — acces direct, organic (nu mai doar din Explorare) ── */}
        <View style={{ marginTop: sp.lg, paddingHorizontal: sp.lg }}>
          <Text style={{ color: s.text, fontSize: 15, fontFamily: theme.typography.fontFamilyBold, marginBottom: 4 }}>
            {t('home.modules', 'Toate modulele')}
          </Text>
          <View style={[styles.modulesCard, { backgroundColor: s.surface, borderColor: s.border }]}>
            <ModulesQuickGrid />
          </View>
        </View>

        {/* ── Pet avatar row ── */}
        {(pets.data?.length ?? 0) > 0 && (
          <View style={{ marginTop: sp.lg }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: sp.lg, gap: 16 }}>
              {pets.data?.map((pet, i) => (
                <Pressable key={pet.id} onPress={() => router.push(`/animale/${pet.id}`)} style={{ alignItems: 'center', gap: 4 }}>
                  <View style={[
                    styles.petAvatar,
                    { borderColor: i === 0 ? s.primary : 'transparent', borderWidth: 2 },
                  ]}>
                    {pet.photo_url ? (
                      <Image source={{ uri: pet.photo_url }} style={{ width: 52, height: 52, borderRadius: 26 }} contentFit="cover" />
                    ) : (
                      <View style={[styles.petAvatarFallback, { backgroundColor: s.surface }]}>
                        <Ionicons name="paw" size={24} color={s.primary} />
                      </View>
                    )}
                  </View>
                  <Text style={{ color: s.text, fontSize: 11, fontFamily: theme.typography.fontFamilySemibold }}>
                    {pet.name}
                  </Text>
                </Pressable>
              ))}
              <Pressable onPress={() => router.push('/animale/nou')} style={{ alignItems: 'center', gap: 4 }}>
                <View style={[styles.petAvatarFallback, { backgroundColor: s.surface, borderColor: s.border, borderWidth: 1 }]}>
                  <Ionicons name="add" size={24} color={s.textMuted} />
                </View>
                <Text style={{ color: s.textMuted, fontSize: 11 }}>{t('myPets.addPet', 'Adaugă animal')}</Text>
              </Pressable>
            </ScrollView>
          </View>
        )}

        {/* ── Upcoming reminder (real medical due-date, if any) ── */}
        {activePet && nextReminder && (
          <Pressable
            onPress={() => router.push(`/animale/${nextReminder.pet_id}`)}
            style={{ paddingHorizontal: sp.lg, marginTop: sp.md }}
          >
            <View style={[styles.reminderCard, { backgroundColor: s.surface, borderColor: s.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                {nextReminder.pet?.photo_url ? (
                  <Image source={{ uri: nextReminder.pet.photo_url }} style={{ width: 40, height: 40, borderRadius: 20 }} contentFit="cover" />
                ) : (
                  <View style={[styles.petAvatarFallback, { backgroundColor: s.background, width: 40, height: 40 }]}>
                    <Ionicons name="paw" size={18} color={s.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: s.text, fontSize: 14, fontFamily: theme.typography.fontFamilySemibold }}>
                    {nextReminder.pet?.name ?? activePet.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    <Ionicons name="calendar-outline" size={12} color={s.textMuted} />
                    <Text style={{ color: s.textMuted, fontSize: 12 }}>{nextReminder.title} · {MEDICAL_TYPE_LABELS[nextReminder.type]}</Text>
                  </View>
                  {nextReminder.next_due_date && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Ionicons name="time-outline" size={12} color={s.textMuted} />
                      <Text style={{ color: s.textMuted, fontSize: 12 }}>
                        {new Date(nextReminder.next_due_date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={s.textMuted} />
            </View>
          </Pressable>
        )}

        {/* ── Feed tabs ── */}
        <View style={{ paddingHorizontal: sp.lg, marginTop: sp.lg }}>
          <View style={[styles.tabRow, { borderColor: s.border }]}>
            {FEED_TABS.map((tab) => (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.tabPill,
                  activeTab === tab
                    ? { backgroundColor: s.primary }
                    : { backgroundColor: s.surface, borderColor: s.border, borderWidth: 1 },
                ]}
              >
                <Text style={{
                  color: activeTab === tab ? '#fff' : s.text,
                  fontSize: 13,
                  fontFamily: theme.typography.fontFamilySemibold,
                }}>
                  {tab === 'Following' ? t('home.tabFollowing', 'Urmăriți') : tab === 'For you' ? t('home.tabForYou', 'Pentru tine') : t('home.tabLocal', 'Local')}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* ── Feed content ── */}
        <View style={{ paddingHorizontal: sp.lg, marginTop: sp.md, gap: sp.md }}>
          {/* Community event card (real next published event) */}
          {nextEvent && (
            <View style={[styles.feedCard, { backgroundColor: s.surface, borderColor: s.border }]}>
              <Pressable onPress={() => router.push('/modul/petevents')}>
                <View style={{ height: 180, borderRadius: 12, overflow: 'hidden', backgroundColor: s.surfaceAlt }}>
                  <View style={{ position: 'absolute', bottom: 10, left: 12, zIndex: 1 }}>
                    <View style={{ backgroundColor: s.primary, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
                      <Text style={{ color: '#fff', fontSize: 11, fontFamily: theme.typography.fontFamilySemibold }}>
                        {t('home.communityEventBadge', 'Eveniment comunitar')}
                      </Text>
                    </View>
                  </View>
                  {nextEvent.photo_url ? (
                    <Image source={{ uri: nextEvent.photo_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="people" size={48} color={s.primary} style={{ opacity: 0.3 }} />
                    </View>
                  )}
                </View>
                <View style={{ padding: 12, paddingBottom: 6, gap: 6 }}>
                  <Text style={{ color: s.text, fontSize: 16, fontFamily: theme.typography.fontFamilyBold }} numberOfLines={1}>
                    {nextEvent.title}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="calendar-outline" size={13} color={s.textMuted} />
                      <Text style={{ color: s.textMuted, fontSize: 12 }}>
                        {new Date(nextEvent.starts_at).toLocaleDateString('ro-RO', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="location-outline" size={13} color={s.textMuted} />
                      <Text style={{ color: s.textMuted, fontSize: 12 }} numberOfLines={1}>{nextEvent.location ?? nextEvent.city}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
              <View style={{ paddingHorizontal: 12, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: s.textMuted, fontSize: 12 }}>{t('events.going_count', '{{n}} participanți', { n: nextEvent.participant_count ?? 0 })}</Text>
                <Pressable
                  style={[styles.joinBtn, { backgroundColor: nextEventRsvp === 'going' ? s.success : s.primary }]}
                  onPress={handleJoinEvent}
                  disabled={setRsvp.isPending || nextEventRsvp === 'going'}
                >
                  <Text style={{ color: '#fff', fontSize: 13, fontFamily: theme.typography.fontFamilySemibold }}>
                    {nextEventRsvp === 'going' ? `✓ ${t('events.rsvp_going', 'Vin')}` : t('events.rsvp_join', 'Particip')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Latest article card (real edu_articles content) */}
          {latestArticle && (
            <Pressable onPress={() => router.push('/modul/petedu')}>
              <View style={[styles.tipsCard, { backgroundColor: s.surface, borderColor: s.border }]}>
                <View style={[styles.tipsBadge, { backgroundColor: `${s.primary}18` }]}>
                  <Text style={{ color: s.primary, fontSize: 11, fontFamily: theme.typography.fontFamilySemibold }}>
                    {t('home.vetTipsBadge', 'Sfaturi veterinare')}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 4, marginLeft: 12 }}>
                  <Text style={{ color: s.text, fontSize: 14, fontFamily: theme.typography.fontFamilySemibold }} numberOfLines={1}>
                    {latestArticle.title}
                  </Text>
                  <Text style={{ color: s.textMuted, fontSize: 12 }} numberOfLines={2}>
                    {latestArticle.body}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={s.textMuted} />
              </View>
            </Pressable>
          )}

          {/* Quick actions row */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: sp.sm }}>
            <Pressable onPress={() => router.push('/(tabs)/explorare')} style={{ flex: 1 }}>
              <View style={[styles.quickAction, { backgroundColor: s.surface, borderColor: s.border }]}>
                <View style={[styles.quickIcon, { backgroundColor: `${s.primary}15` }]}>
                  <Ionicons name="search" size={20} color={s.primary} />
                </View>
                <Text style={{ color: s.text, fontSize: 13, fontFamily: theme.typography.fontFamilySemibold, marginTop: 6 }}>
                  {t('home.findCare', 'Găsește îngrijire')}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => router.push('/(tabs)/petmatch')} style={{ flex: 1 }}>
              <View style={[styles.quickAction, { backgroundColor: s.surface, borderColor: s.border }]}>
                <View style={[styles.quickIcon, { backgroundColor: `${s.primary}15` }]}>
                  <Ionicons name="heart" size={20} color={s.primary} />
                </View>
                <Text style={{ color: s.text, fontSize: 13, fontFamily: theme.typography.fontFamilySemibold, marginTop: 6 }}>
                  {t('nav.petmatch', 'PetMatch')}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => router.push('/(tabs)/harta')} style={{ flex: 1 }}>
              <View style={[styles.quickAction, { backgroundColor: s.surface, borderColor: s.border }]}>
                <View style={[styles.quickIcon, { backgroundColor: `${s.primary}15` }]}>
                  <Ionicons name="map" size={20} color={s.primary} />
                </View>
                <Text style={{ color: s.text, fontSize: 13, fontFamily: theme.typography.fontFamilySemibold, marginTop: 6 }}>
                  {t('nav.map', 'Hartă')}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 7,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  modulesCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  planBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  planCta: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  petAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
  },
  petAvatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  feedCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  joinBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  tipsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 0,
  },
  tipsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  quickAction: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
