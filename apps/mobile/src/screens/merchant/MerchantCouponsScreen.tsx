import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantCouponsApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips, Fab } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatDate, formatPrice } from '@/utils/format';
import type { MerchantCoupon, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantCoupons'>;
const STATUSES = ['ACTIVE', 'DISABLED', 'EXPIRED'] as const;

export default function MerchantCouponsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('ACTIVE');
  const businessId = business!.id;

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'coupons', businessId, status],
    queryFn: () => merchantCouponsApi.list(businessId, status),
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['merchant', 'coupons', businessId] });
  const onError = (e: unknown) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action'));
  const toggle = useMutation({ mutationFn: (c: MerchantCoupon) => merchantCouponsApi.update(c.id, { status: c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }), onSuccess: invalidate, onError });
  const remove = useMutation({ mutationFn: (id: string) => merchantCouponsApi.remove(id), onSuccess: invalidate, onError });

  const discount = (c: MerchantCoupon) =>
    c.type === 'PERCENTAGE' ? `${Number(c.discountValue)}%` : c.type === 'FIXED_AMOUNT' ? formatPrice(Number(c.discountValue)) : t(`marketplace.couponType.${c.type}`);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.coupons')} />
      <Chips value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: t(`marketplace.couponStatus.${s}`) }))} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 96, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="ticket-outline" size={48} color={colors.textMuted} />
              <Text style={styles.name}>{t('marketplace.merchant.coupons.empty')}</Text>
              <Text style={styles.muted}>{t('marketplace.merchant.coupons.emptyHint')}</Text>
            </View>
          }
          renderItem={({ item: c }) => (
            <View style={styles.card}>
              <View style={styles.top}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.name}>{c.title}</Text>
                  <Text style={styles.code}>{c.code}</Text>
                </View>
                <Text style={styles.value}>{discount(c)}</Text>
              </View>
              <Text style={styles.muted}>{formatDate(c.startDate)} – {formatDate(c.endDate)}</Text>
              <Text style={styles.muted}>
                {t('marketplace.merchant.coupons.usage', { used: c.currentUsage, max: c.maxUsage ?? '∞' })}
                {c.minPurchase ? ` · ${t('marketplace.merchant.coupons.minPurchase')}: ${formatPrice(Number(c.minPurchase))}` : ''}
              </Text>
              <View style={styles.actions}>
                {(c.status === 'ACTIVE' || c.status === 'DISABLED') && (
                  <TouchableOpacity style={styles.pill} onPress={() => toggle.mutate(c)}>
                    <Text style={styles.pillText}>{c.status === 'ACTIVE' ? t('marketplace.merchant.coupons.disable') : t('marketplace.merchant.coupons.enable')}</Text>
                  </TouchableOpacity>
                )}
                <View style={{ flex: 1 }} />
                <TouchableOpacity
                  accessibilityLabel={t('common.actions.delete')}
                  onPress={() =>
                    Alert.alert(t('common.actions.delete'), t('marketplace.merchant.coupons.confirmDelete'), [
                      { text: t('mobile.common.cancel'), style: 'cancel' },
                      { text: t('common.actions.delete'), style: 'destructive', onPress: () => remove.mutate(c.id) },
                    ])
                  }
                >
                  <Ionicons name="trash-outline" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
      <Fab label={t('marketplace.merchant.coupons.new')} onPress={() => navigation.navigate('MerchantCouponForm')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  code: { alignSelf: 'flex-start', backgroundColor: colors.muted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, fontFamily: 'Courier', fontSize: 12, color: colors.text },
  value: { ...typography.h3, color: colors.primaryDark },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  pill: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.primary },
});
