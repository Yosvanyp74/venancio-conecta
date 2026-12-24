import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantJobsApi } from '@/api/merchant';
import HighlightButton from '@/components/ads/HighlightButton';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips, Fab } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatDate } from '@/utils/format';
import type { MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantJobs'>;
const STATUSES = ['ACTIVE', 'FILLED', 'CLOSED'] as const;

export default function MerchantJobsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('ACTIVE');
  const businessId = business!.id;

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'jobs', businessId, status],
    queryFn: () => merchantJobsApi.list(businessId, status),
  });
  const change = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) => merchantJobsApi.update(id, { status: next }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['merchant', 'jobs', businessId] }),
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.jobs')} />
      <Chips value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: t(`marketplace.jobStatus.${s}`) }))} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(j) => j.id}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 96, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
              <Text style={styles.name}>{t('marketplace.merchant.jobs.empty')}</Text>
            </View>
          }
          renderItem={({ item: j }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{j.title}</Text>
              <Text style={styles.muted}>
                {t(`mobile.enums.jobType.${j.type}`)} · {j.location} · {formatDate(j.createdAt)}
              </Text>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.pill} onPress={() => navigation.navigate('MerchantApplications', { jobId: j.id, title: j.title })}>
                  <Ionicons name="people-outline" size={16} color={colors.primary} />
                  <Text style={styles.pillText}>{t('marketplace.merchant.jobs.applications', { count: j.applicationsCount })}</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }} />
                <TouchableOpacity style={styles.link} onPress={() => navigation.navigate('MerchantJobForm', { job: j })} accessibilityRole="button">
                  <Text style={[styles.linkText, { color: colors.primary }]}>{t('common.actions.edit')}</Text>
                </TouchableOpacity>
                {j.status === 'ACTIVE' && (
                  <>
                    <TouchableOpacity style={styles.link} onPress={() => change.mutate({ id: j.id, next: 'FILLED' })}>
                      <Text style={styles.linkText}>{t('marketplace.jobStatus.FILLED')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.link} onPress={() => change.mutate({ id: j.id, next: 'CLOSED' })}>
                      <Text style={styles.linkText}>{t('marketplace.jobStatus.CLOSED')}</Text>
                    </TouchableOpacity>
                  </>
                )}
                {j.status !== 'ACTIVE' && j.status !== 'EXPIRED' && (
                  <TouchableOpacity style={styles.link} onPress={() => change.mutate({ id: j.id, next: 'ACTIVE' })}>
                    <Text style={styles.linkText}>{t('marketplace.jobStatus.ACTIVE')}</Text>
                  </TouchableOpacity>
                )}
              </View>
              <HighlightButton kind="job" item={j} published={j.status === 'ACTIVE' && (!j.expiresAt || new Date(j.expiresAt) > new Date())} />
            </View>
          )}
        />
      )}
      <Fab label={t('marketplace.merchant.jobs.new')} onPress={() => navigation.navigate('MerchantJobForm', {})} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.primary },
  link: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  linkText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
});
