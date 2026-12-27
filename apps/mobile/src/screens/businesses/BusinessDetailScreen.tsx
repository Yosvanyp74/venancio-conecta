import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Linking,
  Share,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { businessesApi } from '@/api/businesses';
import { formatNumber, formatPrice } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import ErrorState from '@/components/common/ErrorState';
import BusinessCatalog from '@/components/marketplace/BusinessCatalog';
import { cartCount, cartSubtotal, useCartStore } from '@/store/cartStore';
import OpenBadge from '@/components/businesses/OpenBadge';
import { externalUrl, mapUrl, WEEK_DAYS, whatsappUrl } from '@/types';
import type { HomeStackParamList, Product } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'BusinessDetail'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COVER_HEIGHT = 220;
const LOGO_SIZE = 80;

type TabKey = 'catalog' | 'info' | 'posts' | 'reviews';

const BusinessDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { id } = route.params;
  const queryClient = useQueryClient();
  const requireAuth = useRequireAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('info');
  const [isFollowing, setIsFollowing] = useState(false);
  const [tabTouched, setTabTouched] = useState(false);
  const cartBusinessId = useCartStore((s) => s.business?.id);
  const cartItems = useCartStore((s) => s.items);

  const { data: business, isLoading, isError, refetch } = useQuery({
    queryKey: ['business', id],
    queryFn: () => businessesApi.getById(id),
  });

  const followMutation = useMutation({
    mutationFn: () => businessesApi.follow(id),
    onSuccess: () => {
      setIsFollowing(true);
      queryClient.invalidateQueries({ queryKey: ['business', id] });
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.followFailed')),
  });

  const unfollowMutation = useMutation({
    mutationFn: () => businessesApi.unfollow(id),
    onSuccess: () => {
      setIsFollowing(false);
      queryClient.invalidateQueries({ queryKey: ['business', id] });
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.followFailed')),
  });

  const handleFollowToggle = () => requireAuth(() => (isFollowing ? unfollowMutation : followMutation).mutate());

  const handleShare = async () => {
    if (!business) return;
    try {
      await Share.share({
        message: t('mobile.businessDetail.shareMessage', {
          name: business.name,
          address: business.address,
          city: business.city,
        }),
      });
    } catch {
      // ignore
    }
  };

  const handleContact = () => {
    if (!business) return;
    const url = whatsappUrl(business.whatsapp);
    if (url) {
      Linking.openURL(url).catch(() =>
        Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.whatsappFailed')),
      );
    } else if (business.phone) {
      Linking.openURL(`tel:${business.phone}`).catch(() =>
        Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.callFailed')),
      );
    }
  };

  const requestService = (product: Product) => {
    if (!business) return;
    const whatsapp = whatsappUrl(business.whatsapp);
    if (whatsapp) {
      Linking.openURL(whatsapp + '?text=' + encodeURIComponent(t('marketplace.catalog.serviceMessage', { name: product.name })))
        .catch(() => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.whatsappFailed')));
    } else {
      requireAuth(() => (navigation as any).navigate('MessagesTab', {
        screen: 'Chat', initial: false,
        params: { userId: business.userId, userName: business.name, userAvatar: business.logo ?? undefined },
      }));
    }
  };

  const openLink = (url: string, site?: 'instagram' | 'facebook') => {
    Linking.openURL(externalUrl(url, site)).catch(() => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.linkFailed')));
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !business) {
    return (
      <View style={styles.loaderContainer}>
        <ErrorState onRetry={refetch} />
      </View>
    );
  }

  // Si el negocio vende online, se abre en el catálogo salvo que el usuario elija otra pestaña
  const currentTab: TabKey = !tabTouched && business.acceptsOrders ? 'catalog' : activeTab;
  const itemsHere = cartBusinessId === business.id ? cartItems : [];

  const tabs: { key: TabKey; label: string }[] = [
    ...(business.acceptsOrders ? [{ key: 'catalog' as TabKey, label: t('marketplace.catalog.tab') }] : []),
    { key: 'info', label: t('mobile.businessDetail.tabInfo') },
    { key: 'posts', label: t('mobile.businessDetail.tabPosts') },
    { key: 'reviews', label: t('mobile.businessDetail.tabReviews') },
  ];

  const renderInfoTab = () => (
    <View style={styles.tabContent}>
      {/* Description */}
      {business.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('mobile.businessDetail.description')}</Text>
          <Text style={styles.sectionText}>{business.description}</Text>
        </View>
      )}

      {/* Address */}
      <TouchableOpacity
        style={styles.infoRow}
        onPress={() => openLink(mapUrl(business.name, business.address, business.city, business.state))}
      >
        <Ionicons name="location-outline" size={20} color={colors.primary} />
        <Text style={styles.infoText}>{business.address}, {business.city}, {business.state}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </TouchableOpacity>

      {/* Phone */}
      {business.phone && (
        <TouchableOpacity
          style={styles.infoRow}
          onPress={() => Linking.openURL(`tel:${business.phone}`)}
        >
          <Ionicons name="call-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>{business.phone}</Text>
        </TouchableOpacity>
      )}

      {/* WhatsApp */}
      {whatsappUrl(business.whatsapp) && (
        <TouchableOpacity
          style={styles.infoRow}
          onPress={handleContact}
        >
          <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
          <Text style={styles.infoText}>{business.whatsapp}</Text>
        </TouchableOpacity>
      )}

      {/* Email */}
      {business.email && (
        <TouchableOpacity
          style={styles.infoRow}
          onPress={() => Linking.openURL(`mailto:${business.email}`)}
        >
          <Ionicons name="mail-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>{business.email}</Text>
        </TouchableOpacity>
      )}

      {/* Website */}
      {business.website && (
        <TouchableOpacity style={styles.infoRow} onPress={() => openLink(business.website!)}>
          <Ionicons name="globe-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>{business.website}</Text>
        </TouchableOpacity>
      )}

      {/* Opening Hours */}
      {business.openingHours && WEEK_DAYS.some((day) => business.openingHours![day]) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('mobile.businessDetail.hours')}</Text>
          {WEEK_DAYS.map((day) => {
            const hours = business.openingHours![day];
            return (
              <View key={day} style={styles.hoursRow}>
                <Text style={styles.hoursDay}>{t(`mobile.enums.day.${day}`)}</Text>
                <Text style={styles.hoursTime}>
                  {hours && !hours.closed ? `${hours.open} – ${hours.close}` : t('common.openStatus.closedDay')}
                </Text>
              </View>
            );
          })}
          <Text style={styles.hoursNote}>{t('common.openStatus.holidays')}</Text>
        </View>
      )}

      {/* Social Links */}
      <View style={styles.socialRow}>
        {business.facebook && (
          <TouchableOpacity style={styles.socialButton} onPress={() => openLink(business.facebook!, 'facebook')}>
            <Ionicons name="logo-facebook" size={24} color="#1877F2" />
          </TouchableOpacity>
        )}
        {business.instagram && (
          <TouchableOpacity style={styles.socialButton} onPress={() => openLink(business.instagram!, 'instagram')}>
            <Ionicons name="logo-instagram" size={24} color="#E4405F" />
          </TouchableOpacity>
        )}
        {business.twitter && (
          <TouchableOpacity style={styles.socialButton} onPress={() => openLink(business.twitter!)}>
            <Ionicons name="logo-twitter" size={24} color="#1DA1F2" />
          </TouchableOpacity>
        )}
        {business.tiktok && (
          <TouchableOpacity style={styles.socialButton} onPress={() => openLink(business.tiktok!)}>
            <Ionicons name="logo-tiktok" size={24} color={colors.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories */}
      {business.categories && business.categories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('mobile.businessDetail.categories')}</Text>
          <View style={styles.tagsContainer}>
            {business.categories.map((cat) => (
              <View key={cat.id} style={styles.tag}>
                <Text style={styles.tagText}>{cat.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const renderPostsTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.emptyTabContainer}>
        <Ionicons name="newspaper-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTabText}>{t('mobile.businessDetail.noPosts')}</Text>
      </View>
    </View>
  );

  const renderReviewsTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.emptyTabContainer}>
        <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
        <Text style={styles.emptyTabText}>{t('mobile.businessDetail.noReviews')}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          {business.coverImage ? (
            <Image source={{ uri: business.coverImage }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={[styles.coverImage, styles.coverPlaceholder]}>
              <Ionicons name="image-outline" size={48} color={colors.textMuted} />
            </View>
          )}

          {/* Overlay buttons */}
          <TouchableOpacity
            style={[styles.overlayButton, styles.overlayBackButton, { top: insets.top + spacing.sm }]}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.overlayButton, styles.overlayShareButton, { top: insets.top + spacing.sm }]}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Logo + Name */}
        <View style={styles.profileSection}>
          <View style={styles.logoContainer}>
            {business.logo ? (
              <Image source={{ uri: business.logo }} style={styles.logo} resizeMode="cover" />
            ) : (
              <View style={[styles.logo, styles.logoPlaceholder]}>
                <Ionicons name="business-outline" size={36} color={colors.textMuted} />
              </View>
            )}
          </View>

          <View style={styles.nameSection}>
            <View style={styles.nameRow}>
              <Text style={styles.businessName} numberOfLines={2}>{business.name}</Text>
              {business.verifiedAt && (
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={{ marginLeft: spacing.xs }} />
              )}
            </View>
            <Text style={styles.businessType}>
              {t(`mobile.enums.businessType.${business.businessType}`, { defaultValue: business.businessType })}
            </Text>
            <OpenBadge status={business.openStatus} />
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(business.totalFollowers)}</Text>
            <Text style={styles.statLabel}>{t('mobile.businessDetail.followers')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(business._count?.listings ?? 0)}</Text>
            <Text style={styles.statLabel}>{t('mobile.businessDetail.tabPosts')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatNumber(business.totalReviews)}</Text>
            <Text style={styles.statLabel}>{t('mobile.businessDetail.tabReviews')}</Text>
          </View>
        </View>

        {/* Follow Button */}
        <View style={styles.followContainer}>
          <TouchableOpacity
            style={[styles.followButton, isFollowing && styles.followButtonActive]}
            onPress={handleFollowToggle}
            disabled={followMutation.isPending || unfollowMutation.isPending}
          >
            <Ionicons
              name={isFollowing ? 'heart' : 'heart-outline'}
              size={18}
              color={isFollowing ? colors.white : colors.primary}
            />
            <Text style={[styles.followButtonText, isFollowing && styles.followButtonTextActive]}>
              {isFollowing ? t('mobile.businessDetail.following') : t('mobile.businessDetail.follow')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, currentTab === tab.key && styles.tabActive]}
              onPress={() => {
                setTabTouched(true);
                setActiveTab(tab.key);
              }}
            >
              <Text style={[styles.tabText, currentTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        {currentTab === 'catalog' && <BusinessCatalog business={business} onRequestService={requestService} />}
        {currentTab === 'info' && renderInfoTab()}
        {currentTab === 'posts' && renderPostsTab()}
        {currentTab === 'reviews' && renderReviewsTab()}

        <View style={{ height: itemsHere.length > 0 ? 170 : 100 }} />
      </ScrollView>

      {/* Bottom Contact Button */}
      <View style={styles.bottomBar}>
        {itemsHere.length > 0 && (
          <TouchableOpacity
            style={[styles.contactButton, { backgroundColor: colors.secondaryDark, marginBottom: spacing.sm }]}
            onPress={() => (navigation as any).navigate('Cart')}
          >
            <Ionicons name="cart-outline" size={20} color={colors.white} />
            <Text style={styles.contactButtonText}>
              {t('marketplace.cart.viewCart')} · {cartCount(itemsHere)} · {formatPrice(cartSubtotal(itemsHere))}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.contactButton} onPress={handleContact}>
          <Ionicons
            name={business.whatsapp ? 'logo-whatsapp' : 'call-outline'}
            size={20}
            color={colors.white}
          />
          <Text style={styles.contactButtonText}>{t('mobile.businessDetail.contact')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  coverContainer: {
    position: 'relative',
  },
  coverImage: {
    width: SCREEN_WIDTH,
    height: COVER_HEIGHT,
  },
  coverPlaceholder: {
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayButton: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayBackButton: {
    left: spacing.md,
  },
  overlayShareButton: {
    right: spacing.md,
  },
  profileSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginTop: -LOGO_SIZE / 2,
    alignItems: 'flex-end',
  },
  logoContainer: {
    ...shadows.md,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: borderRadius.lg,
    borderWidth: 3,
    borderColor: colors.white,
  },
  logoPlaceholder: {
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameSection: {
    flex: 1,
    marginLeft: spacing.md,
    paddingBottom: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  businessName: {
    ...typography.h3,
    color: colors.text,
    flexShrink: 1,
  },
  businessType: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.text,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  followContainer: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  followButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  followButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: spacing.sm,
  },
  followButtonTextActive: {
    color: colors.white,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  tabContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sectionText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  infoText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    marginLeft: spacing.md,
  },
  hoursNote: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.sm },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
  },
  hoursDay: {
    ...typography.body,
    color: colors.text,
  },
  hoursTime: {
    ...typography.body,
    color: colors.textSecondary,
  },
  socialRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  socialButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.primaryLight + '30',
    borderRadius: borderRadius.full,
  },
  tagText: {
    ...typography.bodySmall,
    color: colors.primary,
  },
  emptyTabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xxl * 2,
  },
  emptyTabText: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    ...shadows.lg,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  contactButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
});

export default BusinessDetailScreen;
