import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { jobsApi } from '@/api/jobs';
import { JobCard } from '@/components/cards';
import { Chips } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import type { HomeStackParamList, Job } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'Jobs'>;

const LIMIT = 20;

type FilterKey = 'all' | 'full_time' | 'part_time' | 'remote';

const FILTERS: { key: FilterKey; labelKey: string }[] = [
  { key: 'all', labelKey: 'mobile.jobs.filterAll' },
  { key: 'full_time', labelKey: 'mobile.jobs.filterFullTime' },
  { key: 'part_time', labelKey: 'mobile.jobs.filterPartTime' },
  { key: 'remote', labelKey: 'mobile.jobs.filterRemote' },
];

const JobsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const { business, isSuccess: businessesReady } = useCurrentBusiness();

  // Las vagas las publica un negocio: quien no tiene ninguno va antes a registrarlo.
  const handlePublish = () => {
    const openTab = (tab: string, screen: string) => (navigation as any).navigate(tab, { screen, initial: false });
    if (business) {
      openTab('BusinessTab', 'MerchantJobForm');
      return;
    }
    Alert.alert(t('mobile.jobs.needBusinessTitle'), t('mobile.jobs.needBusinessMessage'), [
      { text: t('mobile.common.cancel'), style: 'cancel' },
      { text: t('mobile.profile.createBusiness'), onPress: () => openTab('ProfileTab', 'CreateBusiness') },
    ]);
  };

  const getFilterParams = (filter: FilterKey): Record<string, unknown> => {
    switch (filter) {
      case 'full_time':
        return { type: 'FULL_TIME' };
      case 'part_time':
        return { type: 'PART_TIME' };
      case 'remote':
        return { isRemote: true };
      default:
        return {};
    }
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['jobs', activeFilter],
    queryFn: ({ pageParam = 1 }) =>
      jobsApi.getAll({ page: pageParam, limit: LIMIT, ...getFilterParams(activeFilter) }),
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.page < lastPage.meta.totalPages) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });

  const jobs = data?.pages.flatMap((page) => page.data) ?? [];

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: Job }) => (
      <JobCard
        job={item}
        onPress={() => navigation.navigate('JobDetail', { id: item.id })}
      />
    ),
    [navigation],
  );

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="briefcase-outline" size={64} color={colors.textMuted} />
        <Text style={styles.emptyText}>{t('mobile.jobs.empty')}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('mobile.jobs.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <Chips
        options={FILTERS.map((f) => ({ value: f.key, label: t(f.labelKey) }))}
        value={activeFilter}
        onChange={setActiveFilter}
      />

      {businessesReady && (
        <TouchableOpacity style={styles.publish} onPress={handlePublish} accessibilityRole="button">
          <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
          <View style={styles.publishTexts}>
            <Text style={styles.publishTitle}>{t('mobile.jobs.publish')}</Text>
            <Text style={styles.publishHint}>{t('mobile.jobs.publishHint')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      {/* List */}
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    ...shadows.sm,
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
  publish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primarySoft,
  },
  publishTexts: {
    flex: 1,
  },
  publishTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
  publishHint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xxl * 2,
  },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.md,
  },
});

export default JobsScreen;
