import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { OrderStatus } from '@/types';

const PALETTE: Record<OrderStatus, { bg: string; fg: string }> = {
  PENDING: { bg: colors.warningLight, fg: colors.secondaryDark },
  CONFIRMED: { bg: colors.primarySoft, fg: colors.primaryDark },
  PREPARING: { bg: colors.primarySoft, fg: colors.primaryDark },
  READY_FOR_PICKUP: { bg: colors.successLight, fg: colors.success },
  OUT_FOR_DELIVERY: { bg: colors.successLight, fg: colors.success },
  DELIVERED: { bg: colors.muted, fg: colors.textSecondary },
  CANCELLED: { bg: colors.errorLight, fg: colors.error },
};

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  const p = PALETTE[status];
  return <Text style={[styles.badge, { backgroundColor: p.bg, color: p.fg }]}>{t(`marketplace.orderStatus.${status}`)}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    ...typography.caption,
    fontWeight: '600',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
});
