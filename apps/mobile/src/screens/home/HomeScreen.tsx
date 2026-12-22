import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { listingsApi } from '@/api/listings';
import { categoriesApi } from '@/api/categories';
import { businessesApi } from '@/api/businesses';
import { eventsApi } from '@/api/events';
import { jobsApi } from '@/api/jobs';
import UtilitiesCard from '@/components/utilities/UtilitiesCard';
import ErrorState from '@/components/common/ErrorState';
import { useTranslation } from 'react-i18next';
import { ListingCard } from '@/components/cards';
import { BusinessCard } from '@/components/cards';
import { EventCard } from '@/components/cards';
import { JobCard } from '@/components/cards';
import { useAuthStore } from '@/store/authStore';
import { rootCategories } from '@/types';
import type { HomeStackParamList, Category, Listing, Business, Event, Job } from '@/types';
import CategoryGlyph from '@/components/common/CategoryGlyph';
import BrandLogo from '@/components/common/BrandLogo';
import { settingsApi } from '@/api/settings';
import { notificationsApi } from '@/api/notifications';
import { brand } from '../../../../../packages/brand/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_GAP = spacing.sm;
const LISTING_CARD_WIDTH = (SCREEN_WIDTH - spacing.md * 2 - COLUMN_GAP) / 2;

type NavigationProp = StackNavigationProp<HomeStackParamList, 'Home'>;

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  const {
    data: categories,
    isLoading: categoriesLoading,
    isError: categoriesLoadingErr,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const {
    data: featuredData,
    isLoading: featuredLoading,
    isError: featuredLoadingErr,
  } = useQuery({
    queryKey: ['listings', 'featured'],
    queryFn: () => listingsApi.getAll({ isFeatured: true, limit: 6 }),
  });

  const {
    data: recentData,
    isLoading: recentLoading,
    isError: recentLoadingErr,
  } = useQuery({
    queryKey: ['listings', 'recent'],
    queryFn: () => listingsApi.getAll({ limit: 6 }),
  });

  const {
    data: businessesData,
    isLoading: businessesLoading,
    isError: businessesLoadingErr,
  } = useQuery({
    queryKey: ['businesses'],
    queryFn: () => businessesApi.getAll({ limit: 5 }),
  });

  const {
    data: eventsData,
    isLoading: eventsLoading,
    isError: eventsLoadingErr,
  } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventsApi.getAll({ limit: 5, upcoming: true }),
  });

  const {
    data: jobsData,
    isLoading: jobsLoading,
    isError: jobsLoadingErr,
  } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.getAll({ limit: 5 }),
  });

  const { data: publicSettings } = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: () => settingsApi.getPublic(),
    staleTime: 5 * 60 * 1000,
  });
  const cityName = publicSettings?.cityName ?? brand.defaultCity;
  const cityState = publicSettings ? publicSettings.cityState : brand.defaultState;
  const citySlogan = publicSettings?.citySlogan ?? '';

  const { data: unread } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => notificationsApi.getUnread(),
    enabled: !!user,
    staleTime: 60 * 1000,
  });
  const unreadCount = unread?.unreadCount ?? 0;

  const hasError = categoriesLoadingErr || featuredLoadingErr || recentLoadingErr || businessesLoadingErr || eventsLoadingErr || jobsLoadingErr;

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  }, [queryClient]);

  const featuredListings: Listing[] = featuredData?.data ?? [];
  const recentListings: Listing[] = recentData?.data ?? [];
  const businesses: Business[] = businessesData?.data ?? [];
  const events: Event[] = eventsData?.data ?? [];
  const jobs: Job[] = jobsData?.data ?? [];

  const renderSectionHeader = (title: string, onSeeAll?: () => void) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.seeAllText}>{t('mobile.home.seeAll')} &gt;</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderCategoryItem = ({ item }: { item: Category }) => (
    <TouchableOpacity
      style={styles.categoryItem}
      onPress={() => navigation.navigate('CategoryListings', { categoryId: item.id, categoryName: item.name })}
      activeOpacity={0.7}
    >
      <View style={styles.categoryIcon}>
        <CategoryGlyph icon={item.icon} slug={item.slug} size={26} />
      </View>
      <Text style={styles.categoryName} numberOfLines={2}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderFeaturedItem = ({ item }: { item: Listing }) => (
    <View style={{ width: SCREEN_WIDTH * 0.65, marginRight: spacing.sm }}>
      <ListingCard
        listing={item}
        onPress={() => navigation.navigate('ListingDetail', { id: item.id })}
        horizontal
      />
    </View>
  );

  const renderBusinessItem = ({ item }: { item: Business }) => (
    <View style={{ width: 200, marginRight: spacing.sm }}>
      <BusinessCard
        business={item}
        onPress={() => navigation.navigate('BusinessDetail', { id: item.id })}
      />
    </View>
  );

  const renderEventItem = ({ item }: { item: Event }) => (
    <View style={{ width: 280, marginRight: spacing.sm }}>
      <EventCard
        event={item}
        onPress={() => navigation.navigate('EventDetail', { id: item.id })}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerBrand}>
            <BrandLogo size={40} showName={false} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.cityName} numberOfLines={1}>
                {cityName}
                {cityState ? ` · ${cityState}` : ''}
              </Text>
              {!!citySlogan && (
                <Text style={styles.citySlogan} numberOfLines={1}>
                  {citySlogan}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.headerIcon}
              accessibilityLabel={t('mobile.home.notifications')}
              onPress={() =>
                (navigation as any).getParent()?.navigate('ProfileTab', { screen: 'Notifications', initial: false })
              }
            >
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={t('mobile.home.openProfile')}
              onPress={() => (navigation as any).getParent()?.navigate('ProfileTab')}
            >
              {user?.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : user ? (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>
                    {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        {hasError && <ErrorState compact onRetry={onRefresh} />}

        {/* Search Bar */}
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.7}
          onPress={() => {
            // Navigate to the Search tab
            (navigation as any).getParent()?.navigate('SearchTab');
          }}
        >
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <Text style={styles.searchPlaceholder}>{t('mobile.home.searchPlaceholder')}</Text>
        </TouchableOpacity>

        <UtilitiesCard onPress={() => navigation.navigate('PublicUtilities')} />

        {/* Categories */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.categories'), () => navigation.navigate('Categories'))}
          {categoriesLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : (
            <FlatList
              data={rootCategories(categories)}
              keyExtractor={(item) => item.id}
              renderItem={renderCategoryItem}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesList}
            />
          )}
        </View>

        {/* Destacados */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.featured'), () => navigation.navigate('Listings', { categoryId: undefined }))}
          {featuredLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : featuredListings.length === 0 ? (
            <Text style={styles.emptyText}>{t('mobile.home.noFeatured')}</Text>
          ) : (
            <FlatList
              data={featuredListings}
              keyExtractor={(item) => item.id}
              renderItem={renderFeaturedItem}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.md }}
            />
          )}
        </View>

        {/* Publicaciones recientes */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.recent'), () => navigation.navigate('Listings', { categoryId: undefined }))}
          {recentLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : recentListings.length === 0 ? (
            <Text style={styles.emptyText}>{t('mobile.home.noRecent')}</Text>
          ) : (
            <View style={styles.recentGrid}>
              {recentListings.map((item) => (
                <View key={item.id} style={styles.recentGridItem}>
                  <ListingCard
                    listing={item}
                    onPress={() => navigation.navigate('ListingDetail', { id: item.id })}
                  />
                </View>
              ))}
              <TouchableOpacity
                style={styles.seeMoreButton}
                onPress={() => navigation.navigate('Listings', { categoryId: undefined })}
              >
                <Text style={styles.seeMoreText}>{t('mobile.home.seeMore')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Negocios */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.businesses'), () => navigation.navigate('Businesses'))}
          {businessesLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : businesses.length === 0 ? (
            <Text style={styles.emptyText}>{t('mobile.home.noBusinesses')}</Text>
          ) : (
            <FlatList
              data={businesses}
              keyExtractor={(item) => item.id}
              renderItem={renderBusinessItem}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.md }}
            />
          )}
        </View>

        {/* Eventos */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.events'), () => navigation.navigate('Events'))}
          {eventsLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : events.length === 0 ? (
            <Text style={styles.emptyText}>{t('mobile.home.noEvents')}</Text>
          ) : (
            <FlatList
              data={events}
              keyExtractor={(item) => item.id}
              renderItem={renderEventItem}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.md }}
            />
          )}
        </View>

        {/* Empleos */}
        <View style={styles.section}>
          {renderSectionHeader(t('mobile.home.jobs'), () => navigation.navigate('Jobs'))}
          {jobsLoading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.lg }} />
          ) : jobs.length === 0 ? (
            <Text style={styles.emptyText}>{t('mobile.home.noJobs')}</Text>
          ) : (
            <View style={styles.jobsList}>
              {jobs.map((item) => (
                <JobCard
                  key={item.id}
                  job={item}
                  onPress={() => navigation.navigate('JobDetail', { id: item.id })}
                />
              ))}
            </View>
          )}
        </View>

        <View style={{ height: spacing.xl }} />
      </ScrollView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  cityName: {
    ...typography.h3,
    color: colors.primaryDark,
  },
  citySlogan: {
    ...typography.caption,
    color: colors.secondaryDark,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIcon: {
    padding: spacing.xs,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    ...typography.caption,
    color: colors.white,
    fontWeight: 'bold',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  searchPlaceholder: {
    ...typography.body,
    color: colors.textMuted,
    flex: 1,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
  },
  seeAllText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  categoriesList: {
    paddingHorizontal: spacing.md,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: spacing.md,
    width: 72,
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  categoryName: {
    ...typography.caption,
    color: colors.text,
    textAlign: 'center',
  },
  recentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: COLUMN_GAP,
  },
  recentGridItem: {
    width: LISTING_CARD_WIDTH,
  },
  seeMoreButton: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  seeMoreText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  jobsList: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});

export default HomeScreen;
