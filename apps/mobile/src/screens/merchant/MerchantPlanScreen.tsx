import React from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantPlanApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import PlanCards from '@/components/merchant/PlanCards';
import { Card, SectionTitle } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatDate, formatPrice } from '@/utils/format';
import type { PlanConfig } from '@/types';
import type { MerchantStackParamList } from '@/types/merchant';

function Usage({ label, used, max }: { label: string; used: number; max: number | null }) {
  const { t } = useTranslation();
  const width = max ? Math.min(100, (used / max) * 100) : 100;
  return (
    <View style={styles.usage}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.muted}>
          {max === null ? t('marketplace.merchant.plan.usageUnlimited', { used }) : t('marketplace.merchant.plan.usageOf', { used, max })}
        </Text>
      </View>
      {max !== null && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${width}%` }, used >= max && { backgroundColor: colors.secondary }]} />
        </View>
      )}
      {max !== null && used > max && <Text style={styles.muted}>{t('marketplace.merchant.plan.over')}</Text>}
    </View>
  );
}

/**
 * Plan del negocio y lo que lleva usado. Los precios y el pago solo salen si la administración vende los planes
 * también en la app (`plan.mobile`): Apple y Google ponen condiciones a lo que se cobra en ella.
 */
export default function MerchantPlanScreen({ navigation }: StackScreenProps<MerchantStackParamList, 'MerchantPlan'>) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const { data: plan, isError, refetch } = useQuery({
    queryKey: ['merchant', 'plan', business?.id],
    queryFn: () => merchantPlanApi.get(business!.id),
    enabled: !!business,
    staleTime: 0,
  });
  const onError = (e: unknown) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action'));
  const open = useMutation({
    mutationFn: (p: PlanConfig) => merchantPlanApi.buy(business!.id, p.plan),
    onSuccess: ({ id }) => navigation.navigate('MerchantPayment', { id }),
    onError,
  });
  const cancel = useMutation({ mutationFn: () => merchantPlanApi.cancelRenewal(business!.id), onSuccess: () => refetch(), onError });

  const active = plan?.enabled ? plan : null;
  const renewal = active?.subscription ?? null;
  const renewing = renewal?.status === 'ACTIVE' || renewal?.status === 'PAUSED';
  // Un plan de cortesía sin fecha de fin no se paga.
  const canPay = !!active?.mobile && active.onlinePayment && !renewing && (active.plan === 'FREE' || !!active.expiresAt);

  const buy = (p: PlanConfig) => {
    if (!active || active.plan === 'FREE' || active.plan === p.plan) return open.mutate(p);
    Alert.alert(
      t(`marketplace.merchant.plan.names.${p.plan}`),
      t('marketplace.payments.plan.replaces', { name: t(`marketplace.merchant.plan.names.${active.plan}`) }),
      [{ text: t('mobile.common.cancel'), style: 'cancel' }, { text: t('marketplace.payments.continue'), onPress: () => open.mutate(p) }],
    );
  };
  const confirmCancel = () =>
    Alert.alert(t('marketplace.payments.plan.renewal'), t('marketplace.payments.plan.confirmCancel'), [
      { text: t('common.actions.back'), style: 'cancel' },
      { text: t('marketplace.payments.plan.cancel'), style: 'destructive', onPress: () => cancel.mutate() },
    ]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.plan')} />
      {isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : !plan ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : !plan.enabled ? (
        // Se llega aquí desde un aviso antiguo, con los planes ya apagados.
        <Text style={[styles.muted, styles.off]}>{t('marketplace.merchant.plan.off')}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Card>
            <Text style={styles.muted}>{t('marketplace.merchant.plan.title')}</Text>
            <Text style={styles.name}>{t(`marketplace.merchant.plan.names.${plan.plan}`)}</Text>
            {plan.expiresAt && <Text style={styles.muted}>{t(renewal?.status === 'ACTIVE' ? 'marketplace.payments.plan.paidUntil' : 'marketplace.merchant.plan.until', { date: formatDate(plan.expiresAt) })}</Text>}
          </Card>
          {plan.test && <Text style={styles.note}>{t('marketplace.merchant.plan.test')}</Text>}
          {plan.graceUntil && <Text style={styles.note}>{t('marketplace.merchant.plan.grace', { date: formatDate(plan.graceUntil) })}</Text>}

          <SectionTitle>{t('marketplace.merchant.plan.usage')}</SectionTitle>
          <Card style={{ gap: spacing.md }}>
            <Usage label={t('marketplace.merchant.plan.products')} used={plan.usage.products} max={plan.limits.maxProducts} />
            <Usage label={t('marketplace.merchant.plan.coupons')} used={plan.usage.coupons} max={plan.limits.maxCoupons} />
            <View style={styles.row}>
              <Text style={styles.label}>{t('marketplace.merchant.plan.orders')}</Text>
              <Text style={styles.muted}>{t(`marketplace.merchant.plan.${plan.limits.onlineOrders ? 'included' : 'notIncluded'}`)}</Text>
            </View>
          </Card>

          {renewal && renewing && (
            <>
              <SectionTitle>{t('marketplace.payments.plan.renewal')}</SectionTitle>
              <Card style={{ gap: spacing.md }}>
                <Text style={styles.muted}>
                  {t(`marketplace.payments.plan.renewalStatus.${renewal.status}`, { name: t(`marketplace.merchant.plan.names.${renewal.plan}`), price: formatPrice(renewal.price) })}
                  {renewal.nextBillingDate ? ` ${t('marketplace.payments.plan.next', { date: formatDate(renewal.nextBillingDate) })}` : ''}
                </Text>
                <Button variant="outline" title={t('marketplace.payments.plan.cancel')} onPress={confirmCancel} loading={cancel.isPending} />
              </Card>
            </>
          )}

          {plan.mobile && (
            <>
              <SectionTitle>{t('marketplace.merchant.plan.compare')}</SectionTitle>
              <PlanCards plans={plan.plans} current={plan.plan} onBuy={canPay ? buy : undefined} opening={open.isPending ? open.variables.plan : null} />
              {canPay && <Text style={styles.muted}>{t('marketplace.payments.plan.onceHint')}</Text>}
              {!plan.onlinePayment && plan.contactEmail && (
                <Text style={styles.muted} selectable>{t('marketplace.merchant.plan.contact')} {plan.contactEmail}</Text>
              )}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  off: { padding: spacing.lg, textAlign: 'center' },
  name: { ...typography.h2, color: colors.text },
  note: {
    ...typography.bodySmall,
    color: colors.text,
    backgroundColor: colors.warningLight,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  usage: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  label: { ...typography.body, color: colors.text, flexShrink: 1 },
  muted: { ...typography.bodySmall, color: colors.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.borderLight, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
