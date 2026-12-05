import React from 'react';
import { Text, View, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../theme-provider';

interface StateProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyText?: string;
  /** Emoji mare deasupra titlului (stări personalizate) */
  emoji?: string;
  /** Titlu principal (pentru stări goale personalizate) */
  title?: string;
  /** Descriere sub titlu */
  description?: string;
  children?: React.ReactNode;
}

export function StateView({
  loading,
  error,
  empty,
  emptyText,
  emoji,
  title,
  description,
  children,
}: StateProps) {
  const theme = useAppTheme();
  const t = useTranslation().t;
  const resolvedEmptyText = emptyText ?? t('common.noData', 'Nu există date');
  // `empty` este starea controlată de caller; dacă nu e specificată explicit,
  // cădem pe prezența emoji/title (compatibilitate cu apelurile „doar afișaj").
  const showEmpty = empty !== undefined ? empty : Boolean(emoji || title);
  if (loading) {
    return (
      <View style={{ paddingVertical: 32, alignItems: 'center' }}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={{ paddingVertical: 24, alignItems: 'center' }}>
        <Text style={{ color: theme.colors.danger, textAlign: 'center' }}>{error}</Text>
      </View>
    );
  }
  if (showEmpty) {
    return (
      <View style={{ paddingVertical: 32, paddingHorizontal: 24, alignItems: 'center' }}>
        {emoji && <Text style={{ fontSize: 44, marginBottom: 8 }}>{emoji}</Text>}
        <Text
          style={{
            color: theme.colors.text,
            fontSize: 16,
            fontWeight: '700',
            textAlign: 'center',
          }}
        >
          {title ?? resolvedEmptyText}
        </Text>
        {(description || (!title && !emoji)) && (
          <Text style={{ color: theme.colors.textMuted, textAlign: 'center', marginTop: 6, fontSize: 13 }}>
            {description ?? resolvedEmptyText}
          </Text>
        )}
      </View>
    );
  }
  return <>{children}</>;
}
