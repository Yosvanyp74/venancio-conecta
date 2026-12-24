import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  TextInput,
  ScrollView,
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
import { colors, spacing, typography, borderRadius } from '@/theme';
import { searchApi } from '@/api/search';
import AlertButton from '@/components/alerts/AlertButton';
import { BusinessCard, EventCard, JobCard, ListingCard, ProductCard } from '@/components/cards';
import type { SearchEntity, SearchStackParamList } from '@/types';

type NavigationProp = StackNavigationProp<SearchStackParamList, 'Search'>;

const TABS: { key: SearchEntity; labelKey: string }[] = [
  { key: 'all', labelKey: 'mobile.search.tabAll' },
  { key: 'goods', labelKey: 'mobile.search.tabListings' },
  { key: 'services', labelKey: 'mobile.search.tabServices' },
  { key: 'businesses', labelKey: 'mobile.search.tabBusinesses' },
  { key: 'jobs', labelKey: 'mobile.search.tabJobs' },
  { key: 'events', labelKey: 'mobile.search.tabEvents' },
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
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchEntity>('all');
  const debouncedQuery = useDebounce(query.trim(), 300);

  const { data: trending } = useQuery({
    queryKey: ['search', 'trending'],
    queryFn: () => searchApi.getTrending(),
    enabled: !query && !submittedQuery,
  });

  // Mientras se escribe. Si fallan no se avisa: siempre queda la fila de buscar lo escrito.
  const { data: suggestions } = useQuery({
    queryKey: ['search', 'suggestions', debouncedQuery, i18n.language],
    queryFn: () => searchApi.getSuggestions(debouncedQuery),
    enabled: debouncedQuery.length >= 2 && !submittedQuery,
    placeholderData: (previous) => previous,
  });

  const {
    data: searchResults,
    isLoading: resultsLoading,
    isError: resultsError,
    refetch: refetchResults,
  } = useQuery({
    queryKey: ['search', 'results', submittedQuery, activeTab, i18n.language],
    queryFn: () => searchApi.search({ q: submittedQuery, entity: activeTab, limit: 50 }),
    enabled: !!submittedQuery,
  });

  const submit = useCallback((text: string) => {
    const wanted = text.trim();
    if (!wanted) return;
    setQuery(wanted);
    setSubmittedQuery(wanted);
    setActiveTab('all');
    Keyboard.dismiss();
  }, []);

  // Al cambiar el texto se vuelve a las sugerencias: los resultados eran de otra búsqueda.
  const handleChange = useCallback((text: string) => {
    setQuery(text);
    setSubmittedQuery('');
  }, []);

  const handleClear = useCallback(() => {
    setQuery('');
    setSubmittedQuery('');
    inputRef.current?.focus();
  }, []);

  const { products, listings, businesses, jobs, events } = searchResults?.results ?? {};
  const alertButton = <AlertButton initial={{ kind: 'LISTING', keyword: submittedQuery.slice(0, 60) }} />;

  const renderSearchBar = () => (
    <View style={styles.searchBarContainer}>
      <View style={styles.searchBar}>
        <TouchableOpacity
          onPress={() => (query.trim() ? submit(query) : inputRef.current?.focus())}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('mobile.tabs.search')}
        >
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
        </TouchableOpacity>
        <TextInput
          ref={inputRef}
          style={styles.searchInput}
          placeholder={t('mobile.search.placeholder')}
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={handleChange}
          onSubmitEditing={() => submit(query)}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={handleClear} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('mobile.search.clear')}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  // Sin nada escrito: tendencias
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
                onPress={() => submit(term)}
              >
                <Text style={styles.trendingChipText}>{term}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const suggestionRow = (key: string, label: string, text: string) => (
    <TouchableOpacity key={key} style={styles.suggestionItem} onPress={() => submit(text)} accessibilityRole="button">
      <Ionicons name="search-outline" size={16} color={colors.textMuted} />
      <Text style={styles.suggestionText} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );

  const renderSuggestions = () => (
    <ScrollView contentContainerStyle={styles.suggestionsContainer} keyboardShouldPersistTaps="handled">
      {suggestionRow('typed', t('mobile.search.searchFor', { query: query.trim() }), query)}
      {query.trim().length >= 2 && (suggestions ?? []).map((text) => suggestionRow(`s-${text}`, text, text))}
    </ScrollView>
  );

  /** Un tipo de resultado; en «Todo» lleva título y, si hay más, enlace a su pestaña. */
  const renderSection = <T extends { id: string }>(
    key: string,
    titleKey: string,
    tab: SearchEntity,
    group: { data: T[]; total: number } | undefined,
    renderCard: (item: T) => React.ReactElement,
  ) => {
    if (!group?.data.length) return null;
    return (
      <View key={key} style={styles.section}>
        {activeTab === 'all' && (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t(titleKey)}</Text>
            {group.total > group.data.length && (
              <TouchableOpacity onPress={() => setActiveTab(tab)} accessibilityRole="button">
                <Text style={styles.seeAll}>{t('mobile.search.seeAll', { count: group.total })}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {group.data.map((item) => (
          <View key={item.id} style={styles.resultItem}>{renderCard(item)}</View>
        ))}
      </View>
    );
  };

  const renderResults = () => (
    <View style={styles.resultsContainer}>
      <View style={styles.tabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab.key }}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{t(tab.labelKey)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {resultsLoading ? (
        <ActivityIndicator color={colors.primary} size="large" style={{ paddingVertical: spacing.xxl }} />
      ) : resultsError ? (
        <ErrorState onRetry={refetchResults} />
      ) : !searchResults?.total ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{t('mobile.search.noResultsTitle')}</Text>
          <Text style={styles.emptySubtitle}>{t('mobile.search.noResultsFor', { query: submittedQuery })}</Text>
          {alertButton}
        </View>
      ) : (
        <ScrollView
          key={activeTab}
          contentContainerStyle={styles.resultsList}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {renderSection('products', 'mobile.search.sectionProducts', 'goods', products, (product) => (
            <ProductCard product={product} onPress={() => navigation.navigate('BusinessDetail', { id: product.business.id })} />
          ))}
          {renderSection('listings', 'mobile.search.sectionListings', 'goods', listings, (listing) => (
            <ListingCard listing={listing} horizontal onPress={() => navigation.navigate('ListingDetail', { id: listing.id })} />
          ))}
          {renderSection('businesses', 'mobile.search.tabBusinesses', 'businesses', businesses, (business) => (
            <BusinessCard business={business} onPress={() => navigation.navigate('BusinessDetail', { id: business.id })} />
          ))}
          {renderSection('jobs', 'mobile.search.tabJobs', 'jobs', jobs, (job) => (
            <JobCard job={job} onPress={() => navigation.navigate('JobDetail', { id: job.id })} />
          ))}
          {renderSection('events', 'mobile.search.tabEvents', 'events', events, (event) => (
            <EventCard event={event} onPress={() => navigation.navigate('EventDetail', { id: event.id })} />
          ))}
          {['all', 'goods', 'services'].includes(activeTab) && alertButton}
        </ScrollView>
      )}
    </View>
  );

  const showIdle = !query.trim() && !submittedQuery;
  const showSuggestionsList = !!query.trim() && !submittedQuery;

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
    flex: 1,
    ...typography.body,
    color: colors.text,
  },
  resultsContainer: {
    flex: 1,
  },
  tabsRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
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
  section: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
  },
  seeAll: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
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
