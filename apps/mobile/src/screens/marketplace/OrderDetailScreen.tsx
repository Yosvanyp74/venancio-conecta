import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage, ordersApi } from '@/api/marketplace';
import ErrorState from '@/components/common/ErrorState';
import OrderStatusBadge from '@/components/marketplace/OrderStatusBadge';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatDateTime, formatPrice } from '@/utils/format';
import { useOrdersRealtime } from '@/utils/ordersSocket';
import { whatsappUrl } from '@/types';
import type { HomeStackParamList, Order, OrderStatus } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'OrderDetail'>;
const ACTIVE: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'];

function timeline(order: Order) {
  return [
    { status: 'PENDING' as OrderStatus, at: order.createdAt },
    { status: 'CONFIRMED' as OrderStatus, at: order.confirmedAt },
    { status: 'PREPARING' as OrderStatus, at: order.preparingAt },
    order.type === 'DELIVERY'
      ? { status: 'OUT_FOR_DELIVERY' as OrderStatus, at: order.outForDeliveryAt }
      : { status: 'READY_FOR_PICKUP' as OrderStatus, at: order.readyAt },
    { status: 'DELIVERED' as OrderStatus, at: order.deliveredAt },
  ];
}

export default function OrderDetailScreen({ route }: Props) {
  const { t } = useTranslation();
  const { id } = route.params;
  const queryClient = useQueryClient();
  // Aviso en vivo; el polling queda como respaldo (lento si hay conexión, 20 s si no).
  const [live, setLive] = useState(false);
  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['orders', id],
    queryFn: () => ordersApi.get(id),
    refetchInterval: (query) =>
      query.state.data && ACTIVE.includes(query.state.data.status) ? (live ? 60_000 : 20_000) : false,
  });
  const { connected } = useOrdersRealtime((payload) => {
    if (payload.orderId === id) refetch();
    queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] });
  });
  useEffect(() => setLive(connected), [connected]);

  const cancel = useMutation({
    mutationFn: () => ordersApi.cancel(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(['orders', id], updated);
      queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] });
    },
    onError: (error) => Alert.alert(t('mobile.common.error'), apiErrorMessage(error) ?? t('marketplace.errors.action')),
  });

  const confirmCancel = () =>
    Alert.alert(t('marketplace.myOrders.cancel'), t('marketplace.myOrders.cancelConfirm'), [
      { text: t('common.actions.back'), style: 'cancel' },
      { text: t('marketplace.myOrders.cancel'), style: 'destructive', onPress: () => cancel.mutate() },
    ]);

  const open = (url: string) =>
    Linking.openURL(url).catch(() => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.linkFailed')));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={order ? t('marketplace.order.number', { number: order.number }) : ''} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError || !order ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{order.business.name}</Text>
              <OrderStatusBadge status={order.status} />
            </View>
            {order.status === 'CANCELLED' ? (
              <Text style={styles.cancelled}>
                {t('marketplace.myOrders.wasCancelled')}
                {order.cancelReason ? ` — ${order.cancelReason}` : ''}
              </Text>
            ) : (
              timeline(order).map((step) => (
                <View key={step.status} style={styles.step}>
                  <View style={[styles.dot, step.at ? styles.dotDone : null]}>
                    <Ionicons name="checkmark" size={12} color={step.at ? colors.white : colors.textMuted} />
                  </View>
                  <Text style={[styles.stepText, !step.at && { color: colors.textMuted }]}>{t(`marketplace.orderStatus.${step.status}`)}</Text>
                  {step.at ? <Text style={styles.muted}>{formatDateTime(step.at)}</Text> : null}
                </View>
              ))
            )}
            <View style={styles.actions}>
              <TouchableOpacity style={styles.action} onPress={() => open(`tel:${order.business.phone}`)}>
                <Ionicons name="call-outline" size={16} color={colors.primary} />
                <Text style={styles.actionText}>{t('marketplace.myOrders.call')}</Text>
              </TouchableOpacity>
              {whatsappUrl(order.business.whatsapp || order.business.phone) && (
                <TouchableOpacity
                  style={styles.action}
                  onPress={() => open(whatsappUrl(order.business.whatsapp || order.business.phone)!)}
                >
                  <Ionicons name="logo-whatsapp" size={16} color={colors.primary} />
                  <Text style={styles.actionText}>WhatsApp</Text>
                </TouchableOpacity>
              )}
              {order.status === 'PENDING' && (
                <TouchableOpacity style={[styles.action, { borderColor: colors.error }]} onPress={confirmCancel} disabled={cancel.isPending}>
                  <Text style={[styles.actionText, { color: colors.error }]}>{t('marketplace.myOrders.cancel')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('marketplace.order.items')}</Text>
            {order.items.map((item) => (
              <View key={item.id} style={styles.rowBetween}>
                <Text style={styles.itemText}>
                  {item.quantity}× {item.productName}
                </Text>
                <Text>{formatPrice(Number(item.subtotal))}</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={styles.muted}>{t('marketplace.order.subtotal')}</Text>
              <Text>{formatPrice(Number(order.subtotal))}</Text>
            </View>
            {Number(order.deliveryFee) > 0 && (
              <View style={styles.rowBetween}>
                <Text style={styles.muted}>{t('marketplace.order.deliveryFee')}</Text>
                <Text>{formatPrice(Number(order.deliveryFee))}</Text>
              </View>
            )}
            {Number(order.discount) > 0 && (
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.success }}>{t('marketplace.order.discount')}</Text>
                <Text style={{ color: colors.success }}>-{formatPrice(Number(order.discount))}</Text>
              </View>
            )}
            <View style={styles.rowBetween}>
              <Text style={styles.total}>{t('marketplace.order.total')}</Text>
              <Text style={styles.total}>{formatPrice(Number(order.total))}</Text>
            </View>
            <Text style={styles.muted}>
              {t(`marketplace.orderType.${order.type}`)} · {t(`marketplace.paymentMethod.${order.paymentMethod}`)} · {t(`marketplace.paymentStatus.${order.paymentStatus}`)}
            </Text>
            {order.deliveryAddress ? <Text style={styles.muted}>{order.deliveryAddress}</Text> : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm, ...shadows.sm },
  cardTitle: { ...typography.body, fontWeight: '600', color: colors.text, flexShrink: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  muted: { ...typography.caption, color: colors.textSecondary },
  cancelled: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: borderRadius.md },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.primary },
  stepText: { ...typography.bodySmall, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm + 2, paddingVertical: 6 },
  actionText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  itemText: { ...typography.bodySmall, color: colors.text, flex: 1 },
  divider: { height: 1, backgroundColor: colors.borderLight },
  total: { ...typography.body, fontWeight: '700', color: colors.text },
});
