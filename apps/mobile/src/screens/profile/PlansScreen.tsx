import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { merchantPlanApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import PlanCards from '@/components/merchant/PlanCards';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';
import type { ProfileStackParamList } from '@/types';

/** Planes para quien todavía no tiene negocio. Con negocio se va a su plan (`MerchantPlan`). */
export default function PlansScreen({ navigation }: StackScreenProps<ProfileStackParamList, 'Plans'>) {
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.user?.id);
  const { data: offer, isError, refetch } = useQuery({ queryKey: ['plan-offer', userId], queryFn: merchantPlanApi.offer, enabled: !!userId });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.plan.offerTitle')} />
      {isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : !offer ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : !offer.enabled ? (
        <Text style={[styles.text, styles.off]}>{t('marketplace.merchant.plan.off')}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{t('marketplace.merchant.plan.offerIntro')}</Text>
          <PlanCards plans={offer.plans} />
          <Text style={styles.text}>{t('marketplace.merchant.plan.needBusiness')}</Text>
          <Button title={t('marketplace.merchant.plan.createBusiness')} onPress={() => navigation.navigate('CreateBusiness')} style={{ marginTop: spacing.md }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  title: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  text: { ...typography.bodySmall, color: colors.textSecondary },
  off: { padding: spacing.lg, textAlign: 'center' },
});
