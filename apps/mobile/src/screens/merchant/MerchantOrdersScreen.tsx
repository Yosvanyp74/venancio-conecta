import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { merchantOrdersApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import OrderStatusBadge from '@/components/marketplace/OrderStatusBadge';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice, formatRelativeDate } from '@/utils/format';
import type { OrderStatus } from '@/types';
import type { MerchantOrder, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantOrders'>;

const COLUMNS: { key: string; statuses: OrderStatus[] }[] = [
  { key: 'new', statuses: ['PENDING'] },
  { key: 'accepted', statuses: ['CONFIRMED'] },
  { key: 'preparing', statuses: ['PREPARING'] },
  { key: 'ready', statuses: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'] },
];
const HISTORY: (OrderStatus | '')[] = ['', 'DELIVERED', 'CANCELLED', 'PENDING', 'CONFIRMED', 'PREPARING'];

function OrderRow({ order, onPress }: { order: MerchantOrder; onPress: () => void }) {
  const { t } = useTranslation();
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <TouchableOpacity style={[styles.card, order.status === 'PENDING' && styles.cardNew]} onPress={onPress}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.name}>
          #{order.number} · {order.user.firstName} {order.user.lastName}
        </Text>
        <OrderStatusBadge status={order.status} />
        <Text style={styles.muted}>
          {t('marketplace.order.itemsCount', { count })} · {t(`marketplace.orderType.${order.type}`)} · {formatRelativeDate(order.createdAt)}
        </Text>
      </View>
      <Text style={styles.total}>{formatPrice(Number(order.total))}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function MerchantOrdersScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const [tab, setTab] = useState<'board' | 'history'>('board');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const businessId = business!.id;
  const open = (o: MerchantOrder) => navigation.navigate('MerchantOrderDetail', { id: o.id });

  const active = useQuery({
    queryKey: ['merchant', 'orders', businessId, 'active'],
    queryFn: () => merchantOrdersApi.list(businessId, { active: true, limit: 100 }),
    refetchInterval: 30_000, // respaldo: los avisos en vivo llegan por Socket.IO (ver MerchantRealtimeSync)
  });
  const history = useInfiniteQuery({
    queryKey: ['merchant', 'orders', businessId, 'history', status],
    queryFn: ({ pageParam }) => merchantOrdersApi.list(businessId, { status: status || undefined, page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNext ? last.meta.page + 1 : undefined),
    enabled: tab === 'history',
  });

  const sections = useMemo(
    () =>
      COLUMNS.map((c) => ({
        key: c.key,
        data: (active.data?.data ?? []).filter((o) => c.statuses.includes(o.status)),
      })).filter((s) => s.data.length > 0),
    [active.data],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.orders')} />
      <Chips
        value={tab}
        onChange={setTab}
        options={[
          { value: 'board', label: t('marketplace.merchant.orders.tabs.board') },
          { value: 'history', label: t('marketplace.merchant.orders.tabs.history') },
        ]}
      />

      {tab === 'board' ? (
        active.isLoading ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : active.isError ? (
          <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={active.refetch} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(o) => o.id}
            contentContainerStyle={{ padding: spacing.md, flexGrow: 1 }}
            refreshControl={<RefreshControl refreshing={active.isRefetching} onRefresh={() => { void active.refetch(); }} tintColor={colors.primary} />}
            renderSectionHeader={({ section }) => (
              <Text style={styles.section}>
                {t(`marketplace.merchant.orders.columns.${section.key}`)} · {section.data.length}
              </Text>
            )}
            renderItem={({ item }) => <OrderRow order={item} onPress={() => open(item)} />}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="file-tray-outline" size={48} color={colors.textMuted} />
                <Text style={styles.name}>{t('marketplace.merchant.orders.emptyBoard')}</Text>
                <Text style={styles.muted}>{t('marketplace.merchant.orders.emptyBoardHint')}</Text>
              </View>
            }
            stickySectionHeadersEnabled={false}
          />
        )
      ) : (
        <>
          <Chips value={status} onChange={setStatus} options={HISTORY.map((s) => ({ value: s, label: s ? t(`marketplace.orderStatus.${s}`) : t('marketplace.merchant.orders.all') }))} />
          {history.isLoading ? (
            <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
          ) : history.isError ? (
            <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={history.refetch} />
          ) : (
            <FlatList
              data={history.data?.pages.flatMap((p) => p.data) ?? []}
              keyExtractor={(o) => o.id}
              contentContainerStyle={{ padding: spacing.md, flexGrow: 1 }}
              refreshControl={<RefreshControl refreshing={history.isRefetching} onRefresh={() => { void history.refetch(); }} tintColor={colors.primary} />}
              onEndReached={() => history.hasNextPage && !history.isFetchingNextPage && history.fetchNextPage()}
              onEndReachedThreshold={0.4}
              ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.muted}>{t('marketplace.merchant.orders.emptyHistory')}</Text>
                </View>
              }
              renderItem={({ item }) => <OrderRow order={item} onPress={() => open(item)} />}
            />
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  section: { ...typography.bodySmall, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.xs },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.white, padding: spacing.md, borderRadius: borderRadius.lg, marginBottom: spacing.sm, borderWidth: 1, borderColor: 'transparent', ...shadows.sm },
  cardNew: { borderColor: colors.secondary },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  total: { ...typography.body, fontWeight: '700', color: colors.text },
});
