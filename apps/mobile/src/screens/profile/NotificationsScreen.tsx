import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useCurrentBusiness } from '@/hooks/useMerchant';
import { routeForNotice } from '@/utils/pushNotifications';
import { notificationsApi } from '@/api/notifications';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { formatRelativeDate } from '@/utils/format';
import type { Notification } from '@/types';

const getNotificationIcon = (type: string): keyof typeof Ionicons.glyphMap => {
  switch (type) {
    case 'ALERT_MATCH':
      return 'notifications-circle-outline';
    case 'LISTING_UPDATE':
      return 'time-outline';
    case 'JOB_APPLICATION':
      return 'briefcase-outline';
    case 'EVENT_REMINDER':
      return 'calendar-outline';
    case 'NEW_MESSAGE':
      return 'chatbubble-outline';
    case 'LISTING_SOLD':
      return 'pricetag-outline';
    case 'NEW_REVIEW':
      return 'star-outline';
    case 'NEW_ORDER':
    case 'ORDER_UPDATE':
      return 'cart-outline';
    case 'SYSTEM_ANNOUNCEMENT':
      return 'information-circle-outline';
    case 'COUPON_AVAILABLE':
      return 'ticket-outline';
    default:
      return 'notifications-outline';
  }
};

function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { business } = useCurrentBusiness();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.getAll({ limit: 50 }),
  });

  const notifications: Notification[] = data ?? [];

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.notifications.actionFailed')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.notifications.actionFailed')),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.notifications.actionFailed')),
  });

  const handleLongPress = useCallback(
    (notification: Notification) => {
      Alert.alert(
        t('mobile.notifications.options'),
        notification.title,
        [
          {
            text: t('mobile.notifications.markRead'),
            onPress: () => markAsReadMutation.mutate(notification.id),
          },
          {
            text: t('mobile.notifications.delete'),
            style: 'destructive',
            onPress: () => deleteMutation.mutate(notification.id),
          },
          { text: t('mobile.common.cancel'), style: 'cancel' },
        ],
      );
    },
    [markAsReadMutation, deleteMutation, t],
  );

  const renderItem = ({ item }: { item: Notification }) => {
    const iconName = getNotificationIcon(item.type);

    return (
      <TouchableOpacity
        style={[styles.notificationItem, !item.isRead && styles.unreadItem]}
        onPress={() => {
          if (!item.isRead) {
            markAsReadMutation.mutate(item.id);
          }
          const target = routeForNotice({ ...item.data, type: item.type }, !!business);
          if (target) navigation.navigate(target.tab, { screen: target.screen, params: target.params, initial: false });
        }}
        onLongPress={() => handleLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, !item.isRead && styles.unreadIconContainer]}>
          <Ionicons
            name={iconName}
            size={22}
            color={item.isRead ? colors.textMuted : colors.primary}
          />
        </View>

        <View style={styles.contentContainer}>
          <Text style={[styles.title, !item.isRead && styles.unreadText]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {item.message}
          </Text>
          <Text style={styles.time}>{formatRelativeDate(item.createdAt)}</Text>
        </View>

        {!item.isRead && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="notifications-off-outline" size={64} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>{t('mobile.notifications.emptyTitle')}</Text>
        <Text style={styles.emptySubtitle}>
          {t('mobile.notifications.emptySubtitle')}
        </Text>
      </View>
    );
  };

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('mobile.notifications.title')}</Text>
        {hasUnread ? (
          <TouchableOpacity
            onPress={() => markAllReadMutation.mutate()}
            style={styles.markAllButton}
            disabled={markAllReadMutation.isPending}
          >
            {markAllReadMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={styles.markAllText}>{t('mobile.notifications.markAll')}</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={
            notifications.length === 0 ? styles.emptyList : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => { void refetch(); }}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  backButton: {
    padding: spacing.xs,
    width: 40,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  markAllButton: {
    padding: spacing.xs,
  },
  markAllText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  unreadItem: {
    backgroundColor: `${colors.primary}08`,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  unreadIconContainer: {
    backgroundColor: `${colors.primary}15`,
  },
  contentContainer: {
    flex: 1,
  },
  title: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 2,
  },
  unreadText: {
    fontWeight: '700',
  },
  message: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 18,
  },
  time: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
    marginLeft: spacing.sm,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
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

export default NotificationsScreen;
