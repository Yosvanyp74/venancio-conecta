import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import Button from '@/components/common/Button';
import { Card } from '@/components/merchant/ui';
import { colors, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { PlanConfig, SubscriptionPlan } from '@/types';

interface Props {
  plans: PlanConfig[];
  current?: SubscriptionPlan;
  /** Sin él, solo se comparan. */
  onBuy?: (plan: PlanConfig) => void;
  /** El que se está abriendo. */
  opening?: SubscriptionPlan | null;
}

/** Planes con su precio y lo que incluye cada uno. */
export default function PlanCards({ plans, current, onBuy, opening }: Props) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.merchant.plan.${key}`, options) as string;
  return (
    <>
      {plans.map((p) => {
        const mine = p.plan === current;
        const features: [string, boolean][] = [
          [p.maxProducts === null ? tr('productsUnlimited') : tr('productsUpTo', { count: p.maxProducts }), true],
          [p.maxCoupons === null ? tr('couponsUnlimited') : tr('couponsUpTo', { count: p.maxCoupons }), true],
          [tr(p.onlineOrders ? 'withOrders' : 'withoutOrders'), p.onlineOrders],
        ];
        return (
          <Card key={p.plan} style={[styles.card, mine && styles.mine]}>
            <View style={styles.head}>
              <Text style={styles.name}>{tr(`names.${p.plan}`)}</Text>
              {mine && <Text style={styles.current}>{tr('current')}</Text>}
            </View>
            <Text style={styles.price}>{p.price > 0 ? tr('perMonth', { price: formatPrice(p.price) }) : tr('free')}</Text>
            {features.map(([text, included]) => (
              <View key={text} style={styles.feature}>
                <Ionicons name={included ? 'checkmark' : 'remove'} size={18} color={included ? colors.primary : colors.textMuted} />
                <Text style={styles.text}>{text}</Text>
              </View>
            ))}
            {onBuy && p.available && p.price > 0 && (
              <Button
                title={t(`marketplace.payments.plan.${mine ? 'extend' : 'choose'}`)}
                onPress={() => onBuy(p)}
                loading={opening === p.plan}
                disabled={!!opening}
                style={{ marginTop: spacing.sm }}
              />
            )}
          </Card>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs, marginBottom: spacing.md },
  mine: { borderWidth: 2, borderColor: colors.primary },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  name: { ...typography.h3, color: colors.text, flexShrink: 1 },
  current: { ...typography.caption, color: colors.primaryDark, fontWeight: '600' },
  price: { ...typography.h2, color: colors.text, marginBottom: spacing.xs },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { ...typography.bodySmall, color: colors.textSecondary, flex: 1 },
});
