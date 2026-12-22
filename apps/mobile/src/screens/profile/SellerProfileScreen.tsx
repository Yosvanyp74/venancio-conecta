import React from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { listingsApi } from '@/api/listings';
import { usersApi } from '@/api/users';
import { ListingCard } from '@/components/cards';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuthStore } from '@/store/authStore';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { HomeStackParamList } from '@/types';
import { formatDate, fullName, getInitials } from '@/utils/format';

/** Perfil público de quien publica un anuncio, con sus otros anuncios activos. */
export default function SellerProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<StackNavigationProp<HomeStackParamList, 'SellerProfile'>>();
  const { id } = useRoute<RouteProp<HomeStackParamList, 'SellerProfile'>>().params;
  const requireAuth = useRequireAuth();
  const myId = useAuthStore((s) => s.user?.id);

  const { data: seller, isLoading, isError, refetch } = useQuery({
    queryKey: ['seller', id],
    queryFn: () => usersApi.getById(id),
  });
  const listingsQuery = useInfiniteQuery({
    queryKey: ['listings', 'seller', id],
    queryFn: ({ pageParam }) => listingsApi.getAll({ userId: id, page: pageParam, limit: 20 }),
    getNextPageParam: ({ meta }) => (meta.page < meta.totalPages ? meta.page + 1 : undefined),
    initialPageParam: 1,
  });
  const listings = listingsQuery.data?.pages.flatMap((p) => p.data) ?? [];
  const total = listingsQuery.data?.pages[0]?.meta.total;

  if (isLoading || isError || !seller) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title={t('mobile.sellerProfile.title')} />
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
        ) : (
          <ErrorState onRetry={refetch} />
        )}
      </SafeAreaView>
    );
  }

  const name = fullName(seller.firstName, seller.lastName);
  const place = [seller.city, seller.state].filter(Boolean).join(', ');

  const header = (
    <View>
      <View style={styles.profile}>
        {seller.avatar ? (
          <Image source={{ uri: seller.avatar }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.initials]}>
            <Text style={styles.initialsText}>{getInitials(seller.firstName, seller.lastName)}</Text>
          </View>
        )}
        <Text style={styles.name}>{name}</Text>
        {!!seller.averageRating && (
          <View style={styles.row}>
            <Ionicons name="star" size={16} color={colors.warning} />
            <Text style={styles.meta}>
              {seller.averageRating.toFixed(1)} ({seller.totalReviews ?? 0})
            </Text>
          </View>
        )}
        {!!place && (
          <View style={styles.row}>
            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.meta}>{place}</Text>
          </View>
        )}
        <Text style={styles.meta}>{t('mobile.sellerProfile.memberSince', { date: formatDate(seller.createdAt) })}</Text>
        {!!seller.bio && <Text style={styles.bio}>{seller.bio}</Text>}
        {seller.id !== myId && (
          <TouchableOpacity
            style={styles.contact}
            accessibilityRole="button"
            onPress={() =>
              requireAuth(() =>
                (navigation as any).navigate('MessagesTab', {
                  screen: 'Chat',
                  initial: false,
                  params: { userId: seller.id, userName: name, userAvatar: seller.avatar },
                }),
              )
            }
          >
            <Ionicons name="chatbubble-outline" size={18} color={colors.white} />
            <Text style={styles.contactText}>{t('mobile.sellerProfile.message')}</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={styles.sectionTitle}>
        {t('mobile.sellerProfile.listings')}
        {total !== undefined ? ` (${total})` : ''}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('mobile.sellerProfile.title')} />
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        numColumns={2}
        ListHeaderComponent={header}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <ListingCard listing={item} onPress={() => navigation.push('ListingDetail', { id: item.id })} />
          </View>
        )}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (listingsQuery.hasNextPage && !listingsQuery.isFetchingNextPage) listingsQuery.fetchNextPage();
        }}
        ListEmptyComponent={
          listingsQuery.isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : listingsQuery.isError ? (
            <ErrorState onRetry={listingsQuery.refetch} />
          ) : (
            <Text style={styles.empty}>{t('mobile.sellerProfile.empty')}</Text>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: spacing.xxl },
  list: { padding: spacing.md },
  columns: { justifyContent: 'space-between' },
  card: { width: '48%' },
  profile: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
  },
  avatar: { width: 88, height: 88, borderRadius: 44, marginBottom: spacing.xs },
  initials: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  initialsText: { ...typography.h2, color: colors.white },
  name: { ...typography.h3, color: colors.text, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  meta: { ...typography.bodySmall, color: colors.textSecondary },
  bio: { ...typography.body, color: colors.text, textAlign: 'center', marginTop: spacing.sm },
  contact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
  },
  contactText: { ...typography.body, color: colors.white, fontWeight: '600' },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  empty: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
});
