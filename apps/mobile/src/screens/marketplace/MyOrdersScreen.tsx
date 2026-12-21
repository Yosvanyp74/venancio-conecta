import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useOrdersRealtime } from '@/utils/ordersSocket';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '@/api/marketplace';
import ErrorState from '@/components/common/ErrorState';
import OrderStatusBadge from '@/components/marketplace/OrderStatusBadge';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice, formatRelativeDate } from '@/utils/format';
import type { ProfileStackParamList } from '@/types';

type Props = StackScreenProps<ProfileStackParamList, 'MyOrders'>;

export default function MyOrdersScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['orders', 'mine'],
    queryFn: () => ordersApi.mine(1),
  });
  // La lista se actualiza sola cuando un negocio cambia un pedido.
  useOrdersRealtime(() => refetch());

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.myOrders.title')} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: spacing.md, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
              <Text style={styles.muted}>{t('marketplace.myOrders.empty')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('OrderDetail', { id: item.id })}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name}>{item.business.name}</Text>
                <OrderStatusBadge status={item.status} />
                <Text style={styles.muted}>
                  #{item.number} · {formatRelativeDate(item.createdAt)}
                </Text>
              </View>
              <Text style={styles.total}>{formatPrice(Number(item.total))}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.white, padding: spacing.md, borderRadius: borderRadius.lg, marginBottom: spacing.sm, ...shadows.sm },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  total: { ...typography.body, fontWeight: '700', color: colors.text },
});
