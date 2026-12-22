import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { searchApi } from '@/api/search';
import AlertButton from '@/components/alerts/AlertButton';
import { useAuthStore } from '@/store/authStore';
import { ListingCard } from '@/components/cards';
import { BusinessCard } from '@/components/cards';
import type { SearchStackParamList, Listing, Business } from '@/types';

type NavigationProp = StackNavigationProp<SearchStackParamList, 'Search'>;

const TABS = [
  { key: 'all', labelKey: 'mobile.search.tabAll' },
  { key: 'PRODUCT', labelKey: 'mobile.search.tabListings' },
  { key: 'SERVICE', labelKey: 'mobile.search.tabServices' },
  { key: 'business', labelKey: 'mobile.search.tabBusinesses' },
];

const useDebounce = (value: string, delay: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

const SearchScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const debouncedQuery = useDebounce(query, 300);

  // Trending searches
  const { data: trending } = useQuery({
    queryKey: ['search', 'trending'],
    queryFn: () => searchApi.getTrending(),
    enabled: !query && !submittedQuery,
  });

  // Recent searches
  const { data: recent } = useQuery({
    queryKey: ['search', 'recent'],
    queryFn: () => searchApi.getRecent(),
    enabled: isAuthenticated && !query && !submittedQuery,
  });

  // Suggestions (while typing)
  const { data: suggestions } = useQuery({
    queryKey: ['search', 'suggestions', debouncedQuery],
    queryFn: () => searchApi.getSuggestions(debouncedQuery),
    enabled: !!debouncedQuery && !submittedQuery,
  });

  // Search results
  const {
    data: searchResults,
    isLoading: resultsLoading,
    isError: resultsError,
    refetch: refetchResults,
  } = useQuery({
    queryKey: ['search', 'results', submittedQuery, activeTab],
    queryFn: () =>
      searchApi.search({
        q: submittedQuery,
        type: activeTab === 'all' ? undefined : activeTab,
        limit: 30,
      }),
    enabled: !!submittedQuery,
  });

  const clearHistory = useCallback(async () => {
    await searchApi.clearHistory();
  }, []);

  const handleSubmit = useCallback(() => {
    if (query.trim()) {
      setSubmittedQuery(query.trim());
      Keyboard.dismiss();
    }
  }, [query]);

  const handleSuggestionPress = useCallback((text: string) => {
    setQuery(text);
    setSubmittedQuery(text);
    Keyboard.dismiss();
  }, []);

  const handleClear = useCallback(() => {
    setQuery('');
    setSubmittedQuery('');
    inputRef.current?.focus();
  }, []);

  // Determine what results to show
  const listings: Listing[] = searchResults?.data?.listings ?? searchResults?.listings ?? [];
  const businesses: Business[] = searchResults?.data?.businesses ?? searchResults?.businesses ?? [];
  const hasResults = submittedQuery && (listings.length > 0 || businesses.length > 0);
  const showEmpty = submittedQuery && !resultsLoading && !hasResults;

  const renderSearchBar = () => (
    <View style={styles.searchBarContainer}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color={colors.textMuted} />
        <TextInput
          ref={inputRef}
          style={styles.searchInput}
          placeholder={t('mobile.search.placeholder')}
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (!text) setSubmittedQuery('');
          }}
          onSubmitEditing={handleSubmit}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={handleClear}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  // Idle state: trending + recent
  const renderIdleState = () => (
    <View style={styles.idleContent}>
      {/* Trending */}
      {trending && trending.length > 0 && (
        <View style={styles.idleSection}>
          <View style={styles.idleSectionHeader}>
            <Ionicons name="trending-up-outline" size={18} color={colors.primary} />
            <Text style={styles.idleSectionTitle}>{t('mobile.search.trending')}</Text>
          </View>
          <View style={styles.chipsContainer}>
            {trending.map((term: string, index: number) => (
              <TouchableOpacity
                key={index}
                style={styles.trendingChip}
                onPress={() => handleSuggestionPress(term)}
              >
                <Text style={styles.trendingChipText}>{term}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Recent */}
      {recent && recent.length > 0 && (
        <View style={styles.idleSection}>
          <View style={styles.idleSectionHeader}>
            <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.idleSectionTitle}>{t('mobile.search.recent')}</Text>
            <TouchableOpacity onPress={clearHistory} style={{ marginLeft: 'auto' }}>
              <Text style={styles.clearText}>{t('mobile.search.clear')}</Text>
            </TouchableOpacity>
          </View>
          {recent.map((term: string, index: number) => (
            <TouchableOpacity
              key={index}
              style={styles.recentItem}
              onPress={() => handleSuggestionPress(term)}
            >
              <Ionicons name="time-outline" size={16} color={colors.textMuted} />
              <Text style={styles.recentText}>{term}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  // Suggestions state
  const renderSuggestions = () => (
    <View style={styles.suggestionsContainer}>
      {(suggestions ?? []).map((text: string, index: number) => (
        <TouchableOpacity
          key={index}
          style={styles.suggestionItem}
          onPress={() => handleSuggestionPress(text)}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <Text style={styles.suggestionText}>{text}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  // Results state
  const renderResults = () => (
    <View style={styles.resultsContainer}>
      {/* Tabs */}
      <View style={styles.tabsRow}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}
            >
              {t(tab.labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {resultsLoading ? (
        <ActivityIndicator
          color={colors.primary}
          size="large"
          style={{ paddingVertical: spacing.xxl }}
        />
      ) : resultsError ? (
        <ErrorState onRetry={refetchResults} />
      ) : showEmpty ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{t('mobile.search.noResultsTitle')}</Text>
          <Text style={styles.emptySubtitle}>
            {t('mobile.search.noResultsFor', { query: submittedQuery })}
          </Text>
          <AlertButton initial={{ kind: 'LISTING', keyword: submittedQuery.slice(0, 60) }} />
        </View>
      ) : (
        <FlatList
          data={[
            ...(activeTab !== 'business'
              ? listings.map((l) => ({ type: 'listing' as const, item: l }))
              : []),
            ...(activeTab === 'all' || activeTab === 'business'
              ? businesses.map((b) => ({ type: 'business' as const, item: b }))
              : []),
          ]}
          keyExtractor={(entry, idx) =>
            entry.type === 'listing'
              ? `l-${(entry.item as Listing).id}`
              : `b-${(entry.item as Business).id}`
          }
          renderItem={({ item: entry }) => {
            if (entry.type === 'listing') {
              const listing = entry.item as Listing;
              return (
                <View style={styles.resultItem}>
                  <ListingCard
                    listing={listing}
                    onPress={() =>
                      navigation.navigate('ListingDetail', { id: listing.id })
                    }
                    horizontal
                  />
                </View>
              );
            }
            const business = entry.item as Business;
            return (
              <View style={styles.resultItem}>
                <BusinessCard
                  business={business}
                  onPress={() =>
                    navigation.navigate('BusinessDetail', { id: business.id })
                  }
                />
              </View>
            );
          }}
          contentContainerStyle={styles.resultsList}
          ListFooterComponent={activeTab === 'business' ? undefined : <AlertButton initial={{ kind: 'LISTING', keyword: submittedQuery.slice(0, 60) }} />}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );

  // Decide which content to show
  const showIdle = !query && !submittedQuery;
  const showSuggestionsList =
    !!debouncedQuery && !submittedQuery && suggestions && suggestions.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {renderSearchBar()}
      {/* Tocar fuera de la barra cierra el teclado, que si no tapa las pestañas. */}
      <Pressable style={styles.content} onPress={Keyboard.dismiss} accessible={false}>
        {showIdle && renderIdleState()}
        {showSuggestionsList && renderSuggestions()}
        {!!submittedQuery && renderResults()}
      </Pressable>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  searchBarContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.sm + 2,
  },
  idleContent: {
    padding: spacing.md,
  },
  idleSection: {
    marginBottom: spacing.lg,
  },
  idleSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  idleSectionTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  clearText: {
    ...typography.bodySmall,
    color: colors.primary,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trendingChip: {
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.xl,
  },
  trendingChipText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  recentText: {
    ...typography.body,
    color: colors.text,
  },
  suggestionsContainer: {
    padding: spacing.md,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  suggestionText: {
    ...typography.body,
    color: colors.text,
  },
  resultsContainer: {
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  resultsList: {
    padding: spacing.md,
  },
  resultItem: {
    marginBottom: spacing.sm,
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
});

export default SearchScreen;
