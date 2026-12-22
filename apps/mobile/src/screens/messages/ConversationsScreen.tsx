import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import { messagesApi } from '@/api/messages';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { formatRelativeDate, fullName, getInitials } from '@/utils/format';
import type { Conversation, MessagesStackParamList } from '@/types';

type NavigationProp = StackNavigationProp<MessagesStackParamList, 'Conversations'>;

function ConversationsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();

  const {
    data: conversations,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => messagesApi.getConversations(),
  });

  const handlePress = useCallback(
    (conversation: Conversation) => {
      const { otherUser } = conversation;
      navigation.navigate('Chat', {
        userId: otherUser.id,
        userName: fullName(otherUser.firstName, otherUser.lastName),
        userAvatar: otherUser.avatar ?? undefined,
      });
    },
    [navigation],
  );

  const renderAvatar = (conversation: Conversation) => {
    const { otherUser } = conversation;
    if (otherUser.avatar) {
      return <Image source={{ uri: otherUser.avatar }} style={styles.avatar} />;
    }
    return (
      <View style={[styles.avatar, styles.initialsCircle]}>
        <Text style={styles.initialsText}>
          {getInitials(otherUser.firstName, otherUser.lastName)}
        </Text>
      </View>
    );
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const name = fullName(item.otherUser.firstName, item.otherUser.lastName);
    const isUnread = item.unreadCount > 0;

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => handlePress(item)}
        activeOpacity={0.7}
      >
        {renderAvatar(item)}

        <View style={styles.conversationContent}>
          <View style={styles.topRow}>
            <Text style={[styles.name, isUnread && styles.unreadText]} numberOfLines={1}>
              {name}
            </Text>
            <Text style={[styles.date, isUnread && styles.unreadDate]}>
              {formatRelativeDate(item.lastMessageDate)}
            </Text>
          </View>
          <View style={styles.bottomRow}>
            <Text
              style={[styles.lastMessage, isUnread && styles.unreadText]}
              numberOfLines={1}
            >
              {item.lastMessage}
            </Text>
            {isUnread && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="chatbubbles-outline" size={64} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>{t('mobile.messages.emptyTitle')}</Text>
        <Text style={styles.emptySubtitle}>
          {t('mobile.messages.emptySubtitle')}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={styles.headerTitle}>{t('mobile.messages.title')}</Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.otherUser.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={
            conversations?.length === 0 ? styles.emptyList : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => { void refetch(); }}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  initialsCircle: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  conversationContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  date: {
    ...typography.caption,
    color: colors.textMuted,
  },
  unreadDate: {
    color: colors.primary,
  },
  lastMessage: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
    marginRight: spacing.sm,
  },
  unreadText: {
    fontWeight: '700',
    color: colors.text,
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    minWidth: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
    fontSize: 11,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text,
    marginTop: spacing.md,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});

export default ConversationsScreen;
