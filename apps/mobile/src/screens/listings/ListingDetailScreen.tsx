import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Share,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { listingsApi } from '@/api/listings';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import ReportModal from '@/components/common/ReportModal';
import OwnListingActions from '@/components/listings/OwnListingActions';
import RenewListing from '@/components/listings/RenewListing';
import { useFavorite } from '@/hooks/useFavorite';
import { formatPrice, formatRelativeDate, fullName } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import { useListingFields } from '@/hooks/useListingFields';
import { attributeRows, listingExpiry, soldKind } from '@/types';
import type { HomeStackParamList } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<HomeStackParamList, 'ListingDetail'>;
type RouteType = RouteProp<HomeStackParamList, 'ListingDetail'>;

const ListingDetailScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const { id } = route.params;

  const requireAuth = useRequireAuth();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.getById(id),
  });

  const { own } = useListingFields(listing?.categoryId);

  const { isFavorite, isOwn, canFavorite, toggle } = useFavorite(listing);

  const handleShare = useCallback(async () => {
    if (!listing) return;
    try {
      await Share.share({
        message: `${listing.title} - ${formatPrice(listing.price, listing.currency)}`,
      });
    } catch {
      // ignore
    }
  }, [listing]);

  const handleImageScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentImageIndex(index);
  };

  const renderStars = (rating: number) => {
    const stars: React.ReactNode[] = [];
    const fullStars = Math.floor(rating);
    const hasHalf = rating - fullStars >= 0.5;
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Ionicons key={i} name="star" size={14} color={colors.warning} />);
      } else if (i === fullStars && hasHalf) {
        stars.push(<Ionicons key={i} name="star-half" size={14} color={colors.warning} />);
      } else {
        stars.push(<Ionicons key={i} name="star-outline" size={14} color={colors.warning} />);
      }
    }
    return stars;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !listing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.overlayButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={styles.errorText}>{t('mobile.listingDetail.loadError')}</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.errorLink}>{t('mobile.listingDetail.back')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const images = listing.images ?? [];
  const hasImages = images.length > 0;
  const sellerName = listing.user
    ? fullName(listing.user.firstName, listing.user.lastName)
    : t('mobile.listingDetail.seller');
  const descriptionText = listing.description ?? '';
  const shouldTruncate = descriptionText.length > 250;
  const displayDescription =
    shouldTruncate && !descriptionExpanded
      ? descriptionText.slice(0, 250) + '...'
      : descriptionText;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.imageCarousel}>
          {hasImages ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleImageScroll}
              scrollEventThrottle={16}
            >
              {images.map((img, index) => (
                <Image
                  key={img.id || index}
                  source={{ uri: img.url }}
                  style={styles.carouselImage}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={64} color={colors.textMuted} />
            </View>
          )}

          {/* Overlay buttons */}
          <SafeAreaView style={styles.imageOverlay} edges={['top']}>
            <TouchableOpacity
              style={styles.overlayButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color={colors.white} />
            </TouchableOpacity>
            <View style={styles.overlayRight}>
              <TouchableOpacity style={styles.overlayButton} onPress={handleShare}>
                <Ionicons name="share-outline" size={22} color={colors.white} />
              </TouchableOpacity>
              {canFavorite && (
                <TouchableOpacity
                  style={styles.overlayButton}
                  onPress={toggle}
                >
                  <Ionicons
                    name={isFavorite ? 'heart' : 'heart-outline'}
                    size={22}
                    color={isFavorite ? colors.error : colors.white}
                  />
                </TouchableOpacity>
              )}
            </View>
          </SafeAreaView>

          {/* Pagination dots */}
          {images.length > 1 && (
            <View style={styles.paginationDots}>
              {images.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    currentImageIndex === index && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Title & Price */}
          <Text style={styles.title}>{listing.title}</Text>
          <Text style={styles.price}>
            {formatPrice(listing.price, listing.currency)}
          </Text>
          {listing.isNegotiable && (
            <Text style={styles.negotiable}>{t('mobile.listingDetail.negotiable')}</Text>
          )}

          {listing.status === 'SOLD' && <Text style={styles.sold}>{t(`common.ownListing.${soldKind(listing)}`)}</Text>}
          {isOwn ? (
            <>
              <OwnListingActions listing={listing} onDeleted={() => navigation.goBack()} />
              <RenewListing listing={listing} />
            </>
          ) : (
            listingExpiry(listing).state === 'expired' && <Text style={styles.negotiable}>{t('mobile.expiry.expiredPublic')}</Text>
          )}

          {/* Condition Badge */}
          {listing.condition && (
            <View style={styles.conditionBadge}>
              <Text style={styles.conditionText}>
                {t(`mobile.enums.condition.${listing.condition.toLowerCase()}`, { defaultValue: listing.condition })}
              </Text>
            </View>
          )}

          {/* Seller Info */}
          {listing.user && (
            <TouchableOpacity
              style={styles.sellerRow}
              activeOpacity={0.7}
              accessibilityRole="button"
              onPress={() => navigation.push('SellerProfile', { id: listing.user!.id })}
            >
              {listing.user.avatar ? (
                <Image source={{ uri: listing.user.avatar }} style={styles.sellerAvatar} />
              ) : (
                <View style={[styles.sellerAvatar, styles.sellerAvatarPlaceholder]}>
                  <Ionicons name="person-outline" size={20} color={colors.textMuted} />
                </View>
              )}
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{sellerName}</Text>
                {!!listing.user.averageRating && (
                  <View style={styles.starsRow}>{renderStars(listing.user.averageRating)}</View>
                )}
              </View>
              <Text style={styles.viewProfile}>{t('mobile.listingDetail.viewProfile')}</Text>
            </TouchableOpacity>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.listingDetail.description')}</Text>
            <Text style={styles.descriptionText}>{displayDescription}</Text>
            {shouldTruncate && (
              <TouchableOpacity onPress={() => setDescriptionExpanded(!descriptionExpanded)}>
                <Text style={styles.expandText}>
                  {descriptionExpanded ? t('mobile.listingDetail.seeLess') : t('mobile.listingDetail.seeMore')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.listingDetail.details')}</Text>
            <View style={styles.detailsGrid}>
              {attributeRows(own, listing.attributes, t).map((row) => (
                <View key={row.key} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text style={styles.detailValue}>{row.value}</Text>
                </View>
              ))}
              {listing.category?.name && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('mobile.listingDetail.category')}</Text>
                  <Text style={styles.detailValue}>{listing.category.name}</Text>
                </View>
              )}
              {listing.condition && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('mobile.listingDetail.condition')}</Text>
                  <Text style={styles.detailValue}>
                    {t(`mobile.enums.condition.${listing.condition.toLowerCase()}`, { defaultValue: listing.condition })}
                  </Text>
                </View>
              )}
              {listing.type && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('mobile.listingDetail.type')}</Text>
                  <Text style={styles.detailValue}>{t(`mobile.enums.listingType.${listing.type}`, { defaultValue: listing.type })}</Text>
                </View>
              )}
              {listing.publishedAt && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('mobile.listingDetail.published')}</Text>
                  <Text style={styles.detailValue}>
                    {formatRelativeDate(listing.publishedAt)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Location */}
          {(listing.neighborhood || listing.city || listing.state) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('mobile.listingDetail.location')}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.locationText}>
                  {[listing.neighborhood, listing.city, listing.state].filter(Boolean).join(', ')}
                </Text>
              </View>
            </View>
          )}

          {/* Business Info */}
          {listing.business && (
            <TouchableOpacity
              style={styles.businessCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('BusinessDetail', { id: listing.business!.id })
              }
            >
              {listing.business.logo ? (
                <Image
                  source={{ uri: listing.business.logo }}
                  style={styles.businessLogo}
                />
              ) : (
                <View style={[styles.businessLogo, styles.businessLogoPlaceholder]}>
                  <Ionicons name="business-outline" size={20} color={colors.textMuted} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.businessName}>{listing.business.name}</Text>
                <Text style={styles.businessSlug}>{t('mobile.listingDetail.business')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          {!isOwn && (
            <TouchableOpacity style={styles.reportButton} onPress={() => requireAuth(() => setShowReport(true))} accessibilityRole="button">
              <Ionicons name="flag-outline" size={16} color={colors.textMuted} />
              <Text style={styles.reportText}>{t('common.listingDetail.report')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Bottom spacer for fixed bar */}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Contactar y guardar: no tiene sentido en un anuncio propio */}
      {!isOwn && (
        <View style={styles.bottomBar}>
          {listing.status === 'SOLD' ? (
            <Text style={styles.closedNotice}>{t('common.ownListing.closedNotice')}</Text>
          ) : (
            <TouchableOpacity
              style={styles.contactButton}
              onPress={() => {
                const seller = listing.user;
                if (!seller) return;
                requireAuth(() =>
                  (navigation as any).navigate('MessagesTab', {
                    screen: 'Chat',
                    initial: false,
                    params: { userId: seller.id, userName: fullName(seller.firstName, seller.lastName), userAvatar: seller.avatar },
                  }),
                );
              }}
            >
              <Ionicons name="chatbubble-outline" size={20} color={colors.white} />
              <Text style={styles.contactButtonText}>{t('mobile.listingDetail.contactSeller')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={toggle}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={24}
              color={isFavorite ? colors.error : colors.text}
            />
          </TouchableOpacity>
        </View>
      )}
      <ReportModal visible={showReport} listingId={listing.id} onClose={() => setShowReport(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    ...typography.body,
    color: colors.text,
  },
  errorLink: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  imageCarousel: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
    backgroundColor: colors.backgroundSecondary,
    position: 'relative',
  },
  carouselImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
  },
  imagePlaceholder: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.muted,
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  overlayRight: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  overlayButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paginationDots: {
    position: 'absolute',
    bottom: spacing.sm,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: colors.white,
    width: 20,
  },
  content: {
    padding: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  negotiable: {
    ...typography.bodySmall,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  conditionBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  conditionText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
  },
  sellerAvatarPlaceholder: {
    backgroundColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  sellerName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  starsRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  viewProfile: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  expandText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  detailsGrid: {
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  detailLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  detailValue: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '500',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  locationText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  businessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  businessLogo: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
  },
  businessLogoPlaceholder: {
    backgroundColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  businessName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  businessSlug: {
    ...typography.caption,
    color: colors.success,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
    ...shadows.md,
  },
  reportButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'center', minHeight: 44, padding: spacing.sm },
  reportText: { ...typography.caption, color: colors.textMuted },
  sold: { ...typography.body, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  closedNotice: { ...typography.bodySmall, flex: 1, color: colors.textSecondary },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  contactButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  favoriteButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ListingDetailScreen;
