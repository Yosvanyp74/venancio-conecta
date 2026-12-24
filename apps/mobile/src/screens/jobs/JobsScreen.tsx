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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, shadows } from '@/theme';
import { jobsApi } from '@/api/jobs';
import { JobCard } from '@/components/cards';
import AdBanner from '@/components/ads/AdBanner';
import AlertButton from '@/components/alerts/AlertButton';
import PublishBanner from '@/components/merchant/PublishBanner';
import { Chips } from '@/components/merchant/ui';
import type { HomeStackParamList, Job } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'Jobs'>;

const LIMIT = 20;

type FilterKey = 'all' | 'daily' | 'full_time' | 'part_time' | 'remote';

const FILTERS: { key: FilterKey; labelKey: string }[] = [
  { key: 'all', labelKey: 'mobile.jobs.filterAll' },
  { key: 'daily', labelKey: 'mobile.enums.jobType.DAILY' },
  { key: 'full_time', labelKey: 'mobile.jobs.filterFullTime' },
  { key: 'part_time', labelKey: 'mobile.jobs.filterPartTime' },
  { key: 'remote', labelKey: 'mobile.jobs.filterRemote' },
];

const JobsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const getFilterParams = (filter: FilterKey): Record<string, unknown> => {
    switch (filter) {
      case 'daily':
        return { type: 'DAILY' };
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

      <PublishBanner
        title={t('mobile.jobs.publish')}
        needBusiness={t('mobile.jobs.needBusinessMessage')}
        screen="MerchantJobForm"
        personal={{
          hint: t('mobile.dayJobs.publishHint'),
          question: t('mobile.dayJobs.publishQuestion'),
          businessLabel: t('mobile.dayJobs.forBusiness'),
          label: t('mobile.dayJobs.forMe'),
          onPress: () => (navigation as any).navigate('ProfileTab', { screen: 'DayJobForm', initial: false }),
        }}
      />

      <AlertButton initial={{ kind: 'JOB', dailyOnly: activeFilter === 'daily' }} />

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
          ListHeaderComponent={<AdBanner placement="JOBS" style={{ marginBottom: spacing.md }} />}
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
