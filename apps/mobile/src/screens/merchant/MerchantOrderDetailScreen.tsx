import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantOrdersApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import OrderStatusBadge from '@/components/marketplace/OrderStatusBadge';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Card, SectionTitle } from '@/components/merchant/ui';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatDateTime, formatPrice } from '@/utils/format';
import { whatsappUrl } from '@/types';
import type { OrderStatus } from '@/types';
import type { MerchantOrder, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantOrderDetail'>;

function Detail({ order }: { order: MerchantOrder }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(order.internalNotes ?? '');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');

  const mutation = useMutation({
    mutationFn: (body: { status: OrderStatus; internalNotes?: string; cancelReason?: string }) =>
      merchantOrdersApi.updateStatus(order.id, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(['merchant', 'order', order.id], updated);
      queryClient.invalidateQueries({ queryKey: ['merchant', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['merchant', 'summary'] });
      setCancelling(false);
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const phone = order.customerPhone || order.user.phone;
  const whatsapp = whatsappUrl(phone);
  const advance = order.nextStatuses.filter((s) => s !== 'CANCELLED');
  const canCancel = order.nextStatuses.includes('CANCELLED');

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.top}>
        <OrderStatusBadge status={order.status} />
        <Text style={styles.muted}>
          {t(`marketplace.orderType.${order.type}`)} · {formatDateTime(order.createdAt)}
        </Text>
      </View>

      <SectionTitle>{t('marketplace.order.customer')}</SectionTitle>
      <Card>
        <Text style={styles.strong}>
          {order.user.firstName} {order.user.lastName}
        </Text>
        <Text style={styles.muted}>{order.user.email}</Text>
        {phone ? (
          <View style={styles.contactRow}>
            <TouchableOpacity style={styles.contact} onPress={() => Linking.openURL(`tel:${phone}`)}>
              <Ionicons name="call-outline" size={16} color={colors.primary} />
              <Text style={styles.contactText}>{phone}</Text>
            </TouchableOpacity>
            {whatsapp ? (
              <TouchableOpacity style={styles.contact} onPress={() => Linking.openURL(whatsapp)}>
                <Ionicons name="logo-whatsapp" size={16} color={colors.primary} />
                <Text style={styles.contactText}>WhatsApp</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        {order.deliveryAddress ? (
          <View style={styles.line}>
            <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.body}>{order.deliveryAddress}</Text>
          </View>
        ) : null}
        {order.customerNotes ? (
          <View style={[styles.line, styles.note]}>
            <Ionicons name="reader-outline" size={18} color={colors.secondaryDark} />
            <Text style={styles.body}>{order.customerNotes}</Text>
          </View>
        ) : null}
      </Card>

      <SectionTitle>{t('marketplace.order.items')}</SectionTitle>
      <Card>
        {order.items.map((i) => (
          <View key={i.id} style={styles.item}>
            <Text style={[styles.body, { flex: 1 }]}>
              <Text style={styles.strong}>{i.quantity}× </Text>
              {i.productName}
              {i.notes ? `\n${i.notes}` : ''}
            </Text>
            <Text style={styles.body}>{formatPrice(Number(i.subtotal))}</Text>
          </View>
        ))}
        <View style={styles.sep} />
        <Row label={t('marketplace.order.subtotal')} value={formatPrice(Number(order.subtotal))} />
        {Number(order.deliveryFee) > 0 && <Row label={t('marketplace.order.deliveryFee')} value={formatPrice(Number(order.deliveryFee))} />}
        {Number(order.discount) > 0 && <Row label={`${t('marketplace.order.discount')} ${order.coupon ? `(${order.coupon.code})` : ''}`} value={`-${formatPrice(Number(order.discount))}`} color={colors.success} />}
        <Row label={t('marketplace.order.total')} value={formatPrice(Number(order.total))} bold />
        <Row label={t('marketplace.order.payment')} value={`${t(`marketplace.paymentMethod.${order.paymentMethod}`)} · ${t(`marketplace.paymentStatus.${order.paymentStatus}`)}`} small />
      </Card>

      {order.cancelReason ? (
        <View style={styles.cancelBox}>
          <Text style={{ color: colors.error }}>
            {t('marketplace.order.cancelReason')}: {order.cancelReason}
          </Text>
        </View>
      ) : null}

      {(advance.length > 0 || canCancel) && (
        <>
          <SectionTitle>{t('marketplace.order.internalNotes')}</SectionTitle>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={500}
            placeholder={t('marketplace.merchant.orders.internalNotesHint')}
            placeholderTextColor={colors.textMuted}
          />
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {cancelling ? (
              <>
                <TextInput
                  style={styles.input}
                  value={reason}
                  onChangeText={setReason}
                  maxLength={300}
                  placeholder={t('marketplace.merchant.orders.cancelReasonPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                />
                <Button
                  title={t('marketplace.merchant.orders.confirmCancel')}
                  variant="danger"
                  loading={mutation.isPending}
                  onPress={() => mutation.mutate({ status: 'CANCELLED', cancelReason: reason || undefined, internalNotes: notes })}
                />
                <Button title={t('common.actions.back')} variant="outline" onPress={() => setCancelling(false)} />
              </>
            ) : (
              <>
                {advance.map((next, i) => (
                  <Button
                    key={next}
                    title={t(`marketplace.statusAction.${next}`)}
                    variant={i === 0 ? 'primary' : 'outline'}
                    disabled={mutation.isPending}
                    loading={mutation.isPending && mutation.variables?.status === next}
                    onPress={() => mutation.mutate({ status: next, internalNotes: notes })}
                  />
                ))}
                {canCancel && <Button title={t('marketplace.statusAction.CANCELLED')} variant="outline" onPress={() => setCancelling(true)} />}
              </>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Row({ label, value, bold, small, color }: { label: string; value: string; bold?: boolean; small?: boolean; color?: string }) {
  return (
    <View style={styles.row}>
      <Text style={[small ? styles.muted : styles.body, bold && styles.strong, color ? { color } : null]}>{label}</Text>
      <Text style={[small ? styles.muted : styles.body, bold && styles.strong, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

export default function MerchantOrderDetailScreen({ route }: Props) {
  const { t } = useTranslation();
  const { id } = route.params;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['merchant', 'order', id],
    queryFn: () => merchantOrdersApi.get(id),
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={data ? t('marketplace.order.number', { number: data.number }) : t('marketplace.merchant.nav.orders')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {isLoading ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : isError || !data ? (
          <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
        ) : (
          // key: al cambiar el estado se recrea el formulario con las notas del servidor
          <Detail key={data.id + data.status} order={data} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  top: { gap: spacing.xs },
  muted: { ...typography.caption, color: colors.textSecondary },
  strong: { fontWeight: '700', color: colors.text },
  body: { ...typography.bodySmall, color: colors.text },
  line: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'flex-start' },
  note: { backgroundColor: colors.secondarySoft, padding: spacing.sm, borderRadius: borderRadius.md },
  contactRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  contactText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  item: { flexDirection: 'row', gap: spacing.sm, paddingVertical: 4 },
  sep: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  cancelBox: { backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: borderRadius.md },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm, minHeight: 44, color: colors.text, ...typography.body },
});
