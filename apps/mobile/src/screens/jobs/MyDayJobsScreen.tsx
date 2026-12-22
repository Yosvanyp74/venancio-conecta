import React from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { dayJobsApi } from '@/api/jobs';
import { apiErrorMessage } from '@/api/marketplace';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Fab } from '@/components/merchant/ui';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import type { Job, ProfileStackParamList } from '@/types';
import { formatDayRange, formatPrice } from '@/utils/format';

type Props = StackScreenProps<ProfileStackParamList, 'MyDayJobs'>;

const stateOf = (job: Job) =>
  job.expiresAt && new Date(job.expiresAt) <= new Date() ? 'expired' : job.status === 'ACTIVE' ? 'open' : job.status === 'FILLED' ? 'filled' : 'closed';

export default function MyDayJobsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isRefetching, refetch } = useQuery({ queryKey: ['dayJobs', 'mine'], queryFn: dayJobsApi.mine });
  const toggle = useMutation({
    mutationFn: ({ id, open }: { id: string; open: boolean }) => (open ? dayJobsApi.reopen(id) : dayJobsApi.close(id)),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['dayJobs'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job', id] });
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.dayJobs.saveFailed')),
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('mobile.dayJobs.mine')} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(j) => j.id}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>{t('mobile.dayJobs.mineEmpty')}</Text>}
          renderItem={({ item: job }) => {
            const state = stateOf(job);
            return (
              <View style={styles.card}>
                <TouchableOpacity onPress={() => navigation.navigate('JobDetail', { id: job.id })} accessibilityRole="button">
                  <View style={styles.row}>
                    <Text style={styles.name} numberOfLines={2}>{job.title}</Text>
                    <Text style={[styles.badge, state === 'open' && styles.badgeOpen]}>{t(`mobile.dayJobs.state.${state}`)}</Text>
                  </View>
                  <Text style={styles.muted}>
                    {job.startDate ? formatDayRange(job.startDate, job.endDate) : ''} · {t('mobile.dayJobs.people', { count: job.positions ?? 1 })} ·{' '}
                    {job.salaryMin ? t('mobile.dayJobs.perDay', { amount: formatPrice(job.salaryMin) }) : t('mobile.dayJobs.payToAgree')}
                  </Text>
                </TouchableOpacity>
                <View style={styles.actions}>
                  <TouchableOpacity style={[styles.pill, styles.pillMain]} onPress={() => navigation.navigate('DayJobApplicants', { id: job.id, title: job.title })}>
                    <Text style={styles.pillText}>{t('mobile.dayJobs.interested', { count: job._count?.applications ?? 0 })}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.pill} onPress={() => navigation.navigate('DayJobForm', { id: job.id })}>
                    <Text style={styles.pillText}>{t(state === 'expired' ? 'mobile.dayJobs.repeat' : 'common.actions.edit')}</Text>
                  </TouchableOpacity>
                  {state !== 'expired' && (
                    <TouchableOpacity style={styles.pill} disabled={toggle.isPending} onPress={() => toggle.mutate({ id: job.id, open: state !== 'open' })}>
                      <Text style={styles.pillText}>{t(state === 'open' ? 'mobile.dayJobs.close' : 'mobile.dayJobs.reopen')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}
      <Fab label={t('mobile.dayJobs.new')} onPress={() => navigation.navigate('DayJobForm')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  name: { ...typography.body, fontWeight: '600', color: colors.text, flex: 1 },
  badgeOpen: { backgroundColor: colors.primarySoft, color: colors.primary },
  pillMain: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  badge: { ...typography.caption, backgroundColor: colors.muted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full, overflow: 'hidden', color: colors.textSecondary },
  muted: { ...typography.caption, color: colors.textSecondary },
  empty: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  pill: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.primary },
});
