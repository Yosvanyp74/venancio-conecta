import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { listingsApi } from '@/api/listings';
import { categoriesApi } from '@/api/categories';
import AdBanner from '@/components/ads/AdBanner';
import ListingFilters from '@/components/listings/ListingFilters';
import AlertButton from '@/components/alerts/AlertButton';
import NeighborhoodPicker from '@/components/common/NeighborhoodPicker';
import { ListingCard } from '@/components/cards';
import { filterParams, groupedCategories, keepPrice, NO_FILTERS } from '@/types';
import type { HomeStackParamList, Listing, Category } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_GAP = spacing.sm;
const CARD_WIDTH = (SCREEN_WIDTH - spacing.md * 2 - COLUMN_GAP) / 2;

type NavigationProp = StackNavigationProp<HomeStackParamList, 'Listings'>;
type RouteType = RouteProp<HomeStackParamList, 'Listings'>;

const PAGE_LIMIT = 20;

const SORT_OPTIONS = [
  { labelKey: 'mobile.listings.sortRecent', value: '' },
  { labelKey: 'mobile.listings.sortPriceAsc', value: 'price_asc' },
  { labelKey: 'mobile.listings.sortPriceDesc', value: 'price_desc' },
];

const ListingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const initialCategoryId = route.params?.categoryId;

  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(initialCategoryId);
  const [neighborhood, setNeighborhood] = useState<string>();
  const [filters, setFilters] = useState(NO_FILTERS);
  // Los filtros propios de una categoría no valen para otra.
  const changeCategory = (id: string | undefined) => {
    if (id !== selectedCategoryId) setFilters(keepPrice(filters));
    setSelectedCategoryId(id);
  };
  const [showSortModal, setShowSortModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });


  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ['listings', 'list', selectedCategoryId, neighborhood, sortBy, filters],
    queryFn: ({ pageParam = 1 }) =>
      listingsApi.getAll({
        ...filterParams(filters),
        categoryId: selectedCategoryId,
        neighborhood,
        page: pageParam,
        limit: PAGE_LIMIT,
        sort: sortBy || undefined,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
    initialPageParam: 1,
  });

  const listings: Listing[] = data?.pages.flatMap((page) => page.data) ?? [];
  const selectedCategory = categories?.find((c) => c.id === selectedCategoryId);
  const selectedSortLabel = t(SORT_OPTIONS.find((o) => o.value === sortBy)?.labelKey ?? SORT_OPTIONS[0].labelKey);

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = ({ item }: { item: Listing }) => (
    <View style={styles.cardContainer}>
      <ListingCard
        listing={item}
        onPress={() => navigation.navigate('ListingDetail', { id: item.id })}
      />
    </View>
  );

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <ActivityIndicator
        color={colors.primary}
        style={{ paddingVertical: spacing.md }}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('mobile.listings.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Bar */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={styles.filterChip}
          onPress={() => setShowSortModal(true)}
        >
          <Ionicons name="swap-vertical-outline" size={16} color={colors.primary} />
          <Text style={styles.filterChipText}>{selectedSortLabel}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            selectedCategoryId && styles.filterChipActive,
          ]}
          onPress={() => setShowCategoryModal(true)}
        >
          <Ionicons name="funnel-outline" size={16} color={selectedCategoryId ? colors.white : colors.primary} />
          <Text style={[styles.filterChipText, selectedCategoryId && styles.filterChipTextActive]}>
            {selectedCategory?.name ?? t('mobile.listings.category')}
          </Text>
          <Ionicons name="chevron-down" size={14} color={selectedCategoryId ? colors.white : colors.textSecondary} />
        </TouchableOpacity>

        {selectedCategoryId && (
          <TouchableOpacity
            style={styles.clearFilter}
            onPress={() => changeCategory(undefined)}
          >
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        <ListingFilters
          categoryId={selectedCategoryId}
          value={filters}
          onChange={(next, id) => {
            setFilters(next);
            setSelectedCategoryId(id);
          }}
        />
        <NeighborhoodPicker variant="chip" value={neighborhood} onChange={setNeighborhood} />
      </View>

      {/* Listings List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={<AdBanner placement="LISTINGS" style={{ marginBottom: spacing.md }} />}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && !isFetchingNextPage}
              onRefresh={() => { void refetch(); }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('mobile.listings.emptyTitle')}</Text>
              <Text style={styles.emptySubtitle}>
                {t('mobile.listings.emptyFiltered')}
              </Text>
              <AlertButton initial={{ kind: 'LISTING', categoryId: selectedCategoryId }} />
            </View>
          }
        />
      )}

      {/* Sort Modal */}
      <Modal visible={showSortModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSortModal(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('mobile.listings.sortBy')}</Text>
            {SORT_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={styles.modalOption}
                onPress={() => {
                  setSortBy(option.value);
                  setShowSortModal(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    sortBy === option.value && styles.modalOptionTextActive,
                  ]}
                >
                  {t(option.labelKey)}
                </Text>
                {sortBy === option.value && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Category Modal */}
      <Modal visible={showCategoryModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCategoryModal(false)}
        >
          <View style={[styles.modalContent, { maxHeight: '60%' }]}>
            <Text style={styles.modalTitle}>{t('mobile.listings.category')}</Text>
            <FlatList
              data={groupedCategories(categories)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    changeCategory(item.id);
                    setShowCategoryModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      !!item.parentId && styles.modalOptionChild,
                      selectedCategoryId === item.id && styles.modalOptionTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {selectedCategoryId === item.id && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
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
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.xl,
    gap: spacing.xs,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
  },
  filterChipText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: colors.white,
  },
  clearFilter: {
    padding: spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.md,
  },
  row: {
    gap: COLUMN_GAP,
    marginBottom: COLUMN_GAP,
  },
  cardContainer: {
    width: CARD_WIDTH,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxl * 2,
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalOptionChild: {
    paddingLeft: spacing.lg,
    color: colors.textSecondary,
  },
  modalOptionText: {
    ...typography.body,
    color: colors.text,
  },
  modalOptionTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default ListingsScreen;
