import React from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantJobsApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatDate } from '@/utils/format';
import type { MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantApplications'>;
const ACTIONS = ['INTERVIEW', 'ACCEPTED', 'REJECTED'] as const;

export default function MerchantApplicationsScreen({ route }: Props) {
  const { t } = useTranslation();
  const { jobId, title } = route.params;
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['merchant', 'applications', jobId], queryFn: () => merchantJobsApi.applications(jobId) });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => merchantJobsApi.updateApplication(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['merchant', 'applications', jobId] }),
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={title} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: spacing.md, flexGrow: 1 }}
          ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: spacing.xl }]}>{t('marketplace.merchant.jobs.noApplications')}</Text>}
          renderItem={({ item: a }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{a.user.firstName} {a.user.lastName}</Text>
                <Text style={styles.badge}>{t(`marketplace.applicationStatus.${a.status}`, { defaultValue: a.status })}</Text>
              </View>
              <Text style={styles.muted}>{a.user.email}{a.user.phone ? ` · ${a.user.phone}` : ''} · {formatDate(a.createdAt)}</Text>
              {a.coverLetter ? <Text style={styles.body}>{a.coverLetter}</Text> : null}
              {a.resumeUrl ? (
                <TouchableOpacity onPress={() => Linking.openURL(a.resumeUrl!)}>
                  <Text style={styles.linkText}>{t('marketplace.merchant.jobs.resume')}</Text>
                </TouchableOpacity>
              ) : null}
              <View style={styles.actions}>
                {ACTIONS.map((s) => (
                  <TouchableOpacity key={s} disabled={a.status === s || update.isPending} style={[styles.pill, a.status === s && { opacity: 0.4 }]} onPress={() => update.mutate({ id: a.id, status: s })}>
                    <Text style={styles.pillText}>{t(`marketplace.applicationStatus.${s}`)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  badge: { ...typography.caption, backgroundColor: colors.muted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full, overflow: 'hidden', color: colors.textSecondary },
  body: { ...typography.bodySmall, color: colors.text, marginTop: 4 },
  linkText: { ...typography.caption, color: colors.primary, textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  pill: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.primary },
});
