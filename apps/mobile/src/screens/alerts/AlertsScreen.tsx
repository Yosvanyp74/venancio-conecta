import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { alertsApi } from '@/api/alerts';
import { apiErrorMessage } from '@/api/marketplace';
import AlertFormModal from '@/components/alerts/AlertFormModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Card, Fab } from '@/components/merchant/ui';
import { colors, spacing, typography } from '@/theme';
import type { SavedAlert } from '@/types';
import { formatPrice } from '@/utils/format';

/** Mis alertas: qué se quiere saber en cuanto alguien lo publique. */
export default function AlertsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const { data, isLoading, isError, isRefetching, refetch } = useQuery({ queryKey: ['alerts'], queryFn: alertsApi.mine });
  const remove = useMutation({
    mutationFn: alertsApi.remove,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['alerts'] }),
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.alerts.removeFailed')),
  });

  const nameOf = (a: SavedAlert) =>
    a.keyword || a.category?.name || t(a.dailyOnly ? 'mobile.alerts.anyDaily' : 'mobile.alerts.anyJob');
  const detailOf = (a: SavedAlert) =>
    [
      t(`mobile.alerts.kind.${a.kind}`),
      a.keyword ? a.category?.name : null,
      a.dailyOnly && a.keyword ? t('mobile.enums.jobType.DAILY') : null,
      a.maxPrice ? t('mobile.jobDetail.upTo', { amount: formatPrice(a.maxPrice) }) : null,
    ].filter(Boolean).join(' · ');

  const confirmRemove = (a: SavedAlert) =>
    Alert.alert(t('mobile.alerts.removeTitle'), t('mobile.alerts.removeConfirm', { name: nameOf(a) }), [
      { text: t('mobile.common.cancel'), style: 'cancel' },
      { text: t('mobile.alerts.remove'), style: 'destructive', onPress: () => remove.mutate(a.id) },
    ]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('mobile.alerts.title')} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title={t('mobile.alerts.emptyTitle')}
              message={t('mobile.alerts.empty')}
              actionLabel={t('mobile.alerts.new')}
              onAction={() => setCreating(true)}
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.row}>
              <Ionicons name={item.kind === 'JOB' ? 'briefcase-outline' : 'pricetag-outline'} size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{nameOf(item)}</Text>
                <Text style={styles.detail}>{detailOf(item)}</Text>
              </View>
              <TouchableOpacity onPress={() => confirmRemove(item)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('mobile.alerts.remove')}>
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </Card>
          )}
        />
      )}
      {!!data?.length && <Fab onPress={() => setCreating(true)} label={t('mobile.alerts.new')} />}
      <AlertFormModal visible={creating} onClose={() => setCreating(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  list: { flexGrow: 1, padding: spacing.md, paddingBottom: 96 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  detail: { ...typography.caption, color: colors.textSecondary },
});
