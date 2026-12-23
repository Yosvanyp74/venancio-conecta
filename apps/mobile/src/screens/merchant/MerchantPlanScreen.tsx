import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { merchantPlanApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Card, SectionTitle } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatDate } from '@/utils/format';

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
 * Plan del negocio y lo que lleva usado. A propósito sin precios ni forma de cambiarlo: las tiendas de apps
 * exigen su propio sistema de pago para lo que se vende dentro de la app. Eso está en la web del comerciante.
 */
export default function MerchantPlanScreen() {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const { data: plan, isError, refetch } = useQuery({
    queryKey: ['merchant', 'plan', business?.id],
    queryFn: () => merchantPlanApi.get(business!.id),
    enabled: !!business,
    staleTime: 0,
  });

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
            {plan.expiresAt && <Text style={styles.muted}>{t('marketplace.merchant.plan.until', { date: formatDate(plan.expiresAt) })}</Text>}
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
