import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantEventsApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips, Fab } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import type { Event } from '@/types';
import { formatDateTime } from '@/utils/format';
import type { EventPeriod, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantEvents'>;
const PERIODS: EventPeriod[] = ['upcoming', 'past', 'cancelled'];

export default function MerchantEventsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<EventPeriod>('upcoming');
  const businessId = business!.id;

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'events', businessId, period],
    queryFn: () => merchantEventsApi.list(businessId, period),
  });
  const change = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'PUBLISHED' | 'CANCELLED' }) => merchantEventsApi.update(id, { status }),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'events', businessId] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const confirmCancel = (event: Event) =>
    Alert.alert(t('marketplace.merchant.events.cancelTitle'), t('marketplace.merchant.events.cancelMessage', { title: event.title }), [
      { text: t('marketplace.merchant.events.keep'), style: 'cancel' },
      {
        text: t('marketplace.merchant.events.cancel'),
        style: 'destructive',
        onPress: () => change.mutate({ id: event.id, status: 'CANCELLED' }),
      },
    ]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.events')} />
      <Chips value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p, label: t(`marketplace.merchant.events.period.${p}`) }))} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 96, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
              <Text style={styles.name}>{t('marketplace.merchant.events.empty')}</Text>
            </View>
          }
          renderItem={({ item: e }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{e.title}</Text>
              <Text style={styles.muted}>{formatDateTime(e.startDate)} · {e.isOnline ? t('mobile.eventDetail.online') : e.location}</Text>
              <View style={styles.actions}>
                <Ionicons name="people-outline" size={16} color={colors.primary} />
                <Text style={styles.count}>
                  {e.maxAttendees
                    ? t('marketplace.merchant.events.attendeesOf', { going: e.currentAttendees, max: e.maxAttendees })
                    : t('marketplace.merchant.events.attendees', { count: e.currentAttendees })}
                </Text>
                <View style={{ flex: 1 }} />
                {period === 'upcoming' && (
                  <>
                    <TouchableOpacity style={styles.link} onPress={() => navigation.navigate('MerchantEventForm', { id: e.id })} accessibilityRole="button">
                      <Text style={styles.linkText}>{t('common.actions.edit')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.link} disabled={change.isPending} onPress={() => confirmCancel(e)} accessibilityRole="button">
                      <Text style={[styles.linkText, { color: colors.error }]}>{t('common.actions.cancel')}</Text>
                    </TouchableOpacity>
                  </>
                )}
                {period === 'cancelled' && new Date(e.startDate) > new Date() && (
                  <TouchableOpacity style={styles.link} disabled={change.isPending} onPress={() => change.mutate({ id: e.id, status: 'PUBLISHED' })} accessibilityRole="button">
                    <Text style={styles.linkText}>{t('marketplace.merchant.events.reactivate')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}
      <Fab label={t('marketplace.merchant.events.new')} onPress={() => navigation.navigate('MerchantEventForm')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: 4, ...shadows.sm },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  count: { ...typography.caption, fontWeight: '600', color: colors.primary },
  link: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  linkText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
});
