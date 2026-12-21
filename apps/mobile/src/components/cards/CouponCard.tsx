import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { useTranslation } from 'react-i18next';
import { Coupon, CouponType } from '@/types';
import { formatDate, formatPrice } from '@/utils/format';

interface CouponCardProps {
  coupon: Coupon;
  onPress: () => void;
}

const getDiscountDisplay = (coupon: Coupon, t: (key: string) => string): string => {
  switch (coupon.type) {
    case CouponType.PERCENTAGE:
      return `-${coupon.discountValue}%`;
    case CouponType.FIXED_AMOUNT:
      return formatPrice(coupon.discountValue);
    case CouponType.FREE_SHIPPING:
      return t('mobile.cards.freeShipping');
    case CouponType.BUY_X_GET_Y:
      return t('mobile.cards.promo');
    default:
      return `-${coupon.discountValue}`;
  }
};

const getDiscountColor = (type: CouponType): string => {
  switch (type) {
    case CouponType.PERCENTAGE:
      return colors.error;
    case CouponType.FIXED_AMOUNT:
      return colors.primary;
    case CouponType.FREE_SHIPPING:
      return colors.success;
    case CouponType.BUY_X_GET_Y:
      return colors.secondary;
    default:
      return colors.primary;
  }
};

const CouponCard: React.FC<CouponCardProps> = ({ coupon, onPress }) => {
  const { t } = useTranslation();
  const discountDisplay = getDiscountDisplay(coupon, t);
  const discountBgColor = getDiscountColor(coupon.type);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.discountSection, { backgroundColor: discountBgColor }]}>
        <Text style={styles.discountText} numberOfLines={1} adjustsFontSizeToFit>
          {discountDisplay}
        </Text>
        {coupon.type === CouponType.PERCENTAGE && (
          <Text style={styles.discountLabel}>{t('mobile.cards.discountShort')}</Text>
        )}
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.title} numberOfLines={2}>
          {coupon.title}
        </Text>

        {coupon.business?.name && (
          <View style={styles.businessRow}>
            {coupon.business.logo ? (
              <Image source={{ uri: coupon.business.logo }} style={styles.businessLogo} resizeMode="cover" />
            ) : (
              <Ionicons name="business-outline" size={12} color={colors.textSecondary} />
            )}
            <Text style={styles.businessName} numberOfLines={1}>
              {coupon.business.name}
            </Text>
          </View>
        )}

        <View style={styles.expiryRow}>
          <Ionicons name="time-outline" size={12} color={colors.textMuted} />
          <Text style={styles.expiryText}>Vence: {formatDate(coupon.endDate)}</Text>
        </View>

        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{coupon.code}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    flexDirection: 'row',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  discountSection: {
    width: 90,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.sm,
  },
  discountText: {
    ...typography.h2,
    color: colors.white,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  discountLabel: {
    ...typography.tiny,
    color: colors.white,
    fontWeight: '600',
    marginTop: 2,
    opacity: 0.9,
  },
  infoSection: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'center',
  },
  title: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  businessLogo: {
    width: 16,
    height: 16,
    borderRadius: borderRadius.full,
  },
  businessName: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  expiryText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  codeContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    alignSelf: 'flex-start',
  },
  codeText: {
    ...typography.caption,
    fontWeight: 'bold',
    color: colors.text,
    letterSpacing: 1,
  },
});

export default CouponCard;
