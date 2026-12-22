import React from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { dayJobsApi } from '@/api/jobs';
import { apiErrorMessage } from '@/api/marketplace';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import type { ProfileStackParamList } from '@/types';
import { formatRelativeDate, fullName } from '@/utils/format';

type Props = StackScreenProps<ProfileStackParamList, 'DayJobApplicants'>;

/** Personas interesadas en un trabajo por días: se habla por el chat y se acepta o no. */
export default function DayJobApplicantsScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { id, title } = route.params;
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isRefetching, refetch } = useQuery({
    queryKey: ['dayJobs', 'applicants', id],
    queryFn: () => dayJobsApi.applicants(id),
  });
  const answer = useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: string; status: 'ACCEPTED' | 'REJECTED' }) => dayJobsApi.answer(applicationId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayJobs'] });
      // Al completar las personas el trabajo se cierra y deja la lista pública.
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job', id] });
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.dayJobs.saveFailed')),
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={title} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: spacing.md }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>{t('mobile.dayJobs.noInterested')}</Text>}
          renderItem={({ item: a }) => {
            const name = fullName(a.user.firstName, a.user.lastName);
            return (
              <View style={styles.card}>
                <TouchableOpacity style={styles.person} onPress={() => navigation.navigate('SellerProfile', { id: a.user.id })} accessibilityRole="button">
                  {a.user.avatar ? (
                    <Image source={{ uri: a.user.avatar }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarEmpty]}>
                      <Ionicons name="person-outline" size={20} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{name}</Text>
                    <Text style={styles.muted}>{formatRelativeDate(a.createdAt)}</Text>
                  </View>
                  <Text style={styles.badge}>{t(`marketplace.applicationStatus.${a.status}`, { defaultValue: a.status })}</Text>
                </TouchableOpacity>
                {a.coverLetter ? <Text style={styles.body}>{a.coverLetter}</Text> : null}
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.pill}
                    onPress={() =>
                      (navigation as any).navigate('MessagesTab', {
                        screen: 'Chat',
                        initial: false,
                        params: { userId: a.user.id, userName: name, userAvatar: a.user.avatar ?? undefined },
                      })
                    }
                  >
                    <Text style={styles.pillText}>{t('mobile.dayJobs.chat')}</Text>
                  </TouchableOpacity>
                  {(['ACCEPTED', 'REJECTED'] as const).map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[styles.pill, a.status === status && { opacity: 0.4 }]}
                      disabled={a.status === status || answer.isPending}
                      onPress={() => answer.mutate({ applicationId: a.id, status })}
                    >
                      <Text style={styles.pillText}>{t(status === 'ACCEPTED' ? 'mobile.dayJobs.accept' : 'mobile.dayJobs.reject')}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  avatarEmpty: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  body: { ...typography.bodySmall, color: colors.text, marginTop: 4 },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  badge: { ...typography.caption, backgroundColor: colors.muted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full, overflow: 'hidden', color: colors.textSecondary },
  muted: { ...typography.caption, color: colors.textSecondary },
  empty: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  pill: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { ...typography.caption, fontWeight: '600', color: colors.primary },
});
