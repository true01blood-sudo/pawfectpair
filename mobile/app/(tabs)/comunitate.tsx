/**
 * Ecran Comunitate — lista conversațiilor (matches cu mesaje).
 * Tap pe o conversație → deschide chat-ul realtime.
 */
import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../components/theme-provider';
import { Avatar, StateView } from '../../components/ui';
import { useConversations } from '../../hooks';
import { SPECIES_EMOJI, timeAgoRO, truncate } from '@pawfectpair/shared';
import type { Conversation } from '@pawfectpair/shared';

export default function ComunitateScreen() {
  const t = useTranslation().t;
  const theme = useAppTheme();
  const router = useRouter();
  const convs = useConversations();

  const renderItem = ({ item }: { item: Conversation }) => (
    <Pressable
      onPress={() => router.push({ pathname: '/animale/chat', params: { matchId: item.match.id, petId: item.match.pet_a_id } })}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.colors.surfaceAlt : theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      <Avatar uri={item.other_pet.photo_url} name={item.other_pet.name} size={52} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeMd, fontFamily: theme.typography.fontFamilyBold, flex: 1 }} numberOfLines={1}>
            {item.other_pet.name} {SPECIES_EMOJI[item.other_pet.species as keyof typeof SPECIES_EMOJI]}
          </Text>
          {item.last_message && (
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeXs }}>
              {timeAgoRO(item.last_message.created_at)}
            </Text>
          )}
        </View>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }} numberOfLines={1}>
          {item.last_message?.content ?? truncate(t('community.startConversation', 'Începe conversația!'), 40)}
        </Text>
      </View>
      {item.unread_count > 0 && (
        <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
          <Text style={{ color: theme.colors.textInverse, fontSize: 10, fontWeight: '700' }}>{item.unread_count}</Text>
        </View>
      )}
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['top']}>
      <View style={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.text, fontSize: theme.typography.fontSizeXl, fontFamily: theme.typography.fontFamilyBold }}>
          {t('community.title', 'Conversații')}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizeSm }}>
          {t('community.subtitle', 'Mesagerie în timp real cu matches-urile tale')}
        </Text>
      </View>
      <StateView
        loading={convs.isLoading}
        error={convs.error?.message}
        empty={convs.data?.length === 0}
        emptyText={`${t('community.noConversations', 'Încă nu ai niciun match.')} ${t('community.noConversationsDesc', 'Folosește PetMatch pentru a găsi companioni!')}`}
      >
        <FlatList
          data={convs.data ?? []}
          keyExtractor={(item) => item.match.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: theme.spacing.md, gap: theme.spacing.sm , maxWidth: 720, width: '100%', alignSelf: 'center' }}
          refreshControl={
            <RefreshControl refreshing={convs.isRefetching} onRefresh={() => convs.refetch()} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        />
      </StateView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
