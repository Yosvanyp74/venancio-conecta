import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { couponsApi } from '@/api/coupons';
import { formatDate, formatPrice } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import type { HomeStackParamList } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'CouponDetail'>;

const CouponDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { id } = route.params;
  const queryClient = useQueryClient();

  const { data: coupon, isLoading, isError, refetch } = useQuery({
    queryKey: ['coupon', id],
    queryFn: () => couponsApi.getById(id),
  });

  const requireAuth = useRequireAuth();
  const redeemMutation = useMutation({
    mutationFn: () => couponsApi.redeem(coupon!.code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupon', id] });
      Alert.alert(t('mobile.common.success'), t('mobile.couponDetail.redeemSuccess'));
    },
    onError: () => {
      Alert.alert(t('mobile.common.error'), t('mobile.couponDetail.redeemFailed'));
    },
  });

  const handleCopyCode = () => {
    if (!coupon) return;
    Alert.alert(t('mobile.couponDetail.code'), coupon.code);
  };

  const handleRedeem = () => {
    Alert.alert(
      t('mobile.couponDetail.redeem'),
      t('mobile.couponDetail.redeemConfirm'),
      [
        { text: t('mobile.common.cancel'), style: 'cancel' },
        { text: t('mobile.couponDetail.redeemAction'), onPress: () => redeemMutation.mutate() },
      ],
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !coupon) {
    return (
      <View style={styles.loaderContainer}>
        <ErrorState onRetry={refetch} />
      </View>
    );
  }

  const discountDisplay =
    coupon.type === 'PERCENTAGE'
      ? `${coupon.discountValue}%`
      : coupon.type === 'FREE_SHIPPING'
        ? t('mobile.enums.couponType.FREE_SHIPPING')
        : formatPrice(coupon.discountValue);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('mobile.couponDetail.title')}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Discount Display */}
        <View style={styles.discountContainer}>
          <View style={styles.discountCircle}>
            <Text style={styles.discountValue}>{discountDisplay}</Text>
            <Text style={styles.discountLabel}>
              {t(`mobile.enums.couponType.${coupon.type}`, { defaultValue: t('mobile.couponDetail.discount') })}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* Title & Description */}
          <Text style={styles.title}>{coupon.title}</Text>
          {coupon.description && (
            <Text style={styles.description}>{coupon.description}</Text>
          )}

          {/* Business Info */}
          {coupon.business && (
            <TouchableOpacity
              style={styles.businessRow}
              onPress={() => navigation.navigate('BusinessDetail', { id: coupon.business!.id })}
            >
              {coupon.business.logo ? (
                <Image source={{ uri: coupon.business.logo }} style={styles.businessLogo} />
              ) : (
                <View style={[styles.businessLogo, styles.businessLogoPlaceholder]}>
                  <Ionicons name="business-outline" size={16} color={colors.textMuted} />
                </View>
              )}
              <Text style={styles.businessName}>{coupon.business.name}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          {/* Code Box */}
          <View style={styles.codeSection}>
            <Text style={styles.codeSectionLabel}>{t('mobile.couponDetail.code')}</Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{coupon.code}</Text>
              <TouchableOpacity style={styles.copyButton} onPress={handleCopyCode}>
                <Ionicons name="copy-outline" size={18} color={colors.primary} />
                <Text style={styles.copyButtonText}>{t('mobile.couponDetail.copy')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.couponDetail.details')}</Text>

            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
              <Text style={styles.detailLabel}>{t('mobile.couponDetail.validFrom')}</Text>
              <Text style={styles.detailValue}>{formatDate(coupon.startDate)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
              <Text style={styles.detailLabel}>{t('mobile.couponDetail.validUntil')}</Text>
              <Text style={styles.detailValue}>{formatDate(coupon.endDate)}</Text>
            </View>

            {coupon.minPurchase != null && Number(coupon.minPurchase) > 0 && (
              <View style={styles.detailRow}>
                <Ionicons name="cart-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.detailLabel}>{t('mobile.couponDetail.minPurchase')}</Text>
                <Text style={styles.detailValue}>{formatPrice(coupon.minPurchase)}</Text>
              </View>
            )}

            {coupon.maxDiscount != null && Number(coupon.maxDiscount) > 0 && (
              <View style={styles.detailRow}>
                <Ionicons name="trending-down-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.detailLabel}>{t('mobile.couponDetail.maxDiscount')}</Text>
                <Text style={styles.detailValue}>{formatPrice(coupon.maxDiscount)}</Text>
              </View>
            )}
          </View>

          {/* Usage */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.couponDetail.usage')}</Text>
            <View style={styles.usageBar}>
              <View style={styles.usageTrack}>
                <View
                  style={[
                    styles.usageFill,
                    {
                      width: coupon.maxUsage
                        ? `${Math.min((coupon.currentUsage / coupon.maxUsage) * 100, 100)}%`
                        : '0%',
                    },
                  ]}
                />
              </View>
              <Text style={styles.usageText}>
                {coupon.currentUsage}
                {coupon.maxUsage ? ` / ${coupon.maxUsage}` : ''} {t('mobile.couponDetail.uses')}
              </Text>
            </View>
          </View>

          {/* Terms */}
          {coupon.terms && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('mobile.couponDetail.terms')}</Text>
              <Text style={styles.termsText}>{coupon.terms}</Text>
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Redeem Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.redeemButton}
          onPress={() => requireAuth(handleRedeem)}
          disabled={redeemMutation.isPending}
        >
          {redeemMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <>
              <Ionicons name="gift-outline" size={20} color={colors.white} />
              <Text style={styles.redeemButtonText}>{t('mobile.couponDetail.redeem')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  discountContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.primary + '10',
  },
  discountCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  discountValue: {
    ...typography.h1,
    color: colors.white,
    fontSize: 36,
  },
  discountLabel: {
    ...typography.caption,
    color: colors.white,
    opacity: 0.9,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  businessLogo: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
  },
  businessLogoPlaceholder: {
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  codeSection: {
    marginBottom: spacing.lg,
  },
  codeSectionLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  codeText: {
    ...typography.h3,
    color: colors.primary,
    letterSpacing: 2,
    fontWeight: 'bold',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight + '30',
    borderRadius: borderRadius.md,
  },
  copyButtonText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  detailLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  detailValue: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  usageBar: {
    gap: spacing.sm,
  },
  usageTrack: {
    height: 8,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  usageText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  termsText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    ...shadows.lg,
  },
  redeemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  redeemButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
});

export default CouponDetailScreen;
