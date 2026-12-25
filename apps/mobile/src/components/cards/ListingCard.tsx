import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { useTranslation } from 'react-i18next';
import { cardSummary, Listing, listingExpiry, soldKind } from '@/types';
import { useListingFields } from '@/hooks/useListingFields';
import { useFavorite } from '@/hooks/useFavorite';
import { formatPrice, formatRelativeDate } from '@/utils/format';

interface ListingCardProps {
  listing: Listing;
  onPress: () => void;
  horizontal?: boolean;
  /** Muestra el estado cuando el anuncio no está activo («Mis anuncios» y favoritos). */
  showStatus?: boolean;
}

const ListingCard: React.FC<ListingCardProps> = ({ listing, onPress, horizontal = false, showStatus = false }) => {
  const { t } = useTranslation();
  const { isFavorite, canFavorite, toggle } = useFavorite(listing);
  const hasImage = listing.images && listing.images.length > 0;
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = hasImage && !imageFailed ? listing.images![0].thumbnail || listing.images![0].url : null;
  const locationText = listing.neighborhood || listing.city || listing.location || '';
  const expired = listingExpiry(listing).state === 'expired';
  const status = expired
    ? t('mobile.expiry.badge')
    : listing.status === 'SOLD'
      ? t(`common.ownListing.${soldKind(listing)}`)
      : t(`mobile.enums.listingStatus.${listing.status}`);
  // «2015 · 80.000 km»
  const { own } = useListingFields(listing.categoryId);
  const specs = cardSummary(own, listing.attributes, t);

  if (horizontal) {
    return (
      <TouchableOpacity style={styles.horizontalCard} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.horizontalImageContainer}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.horizontalImage} resizeMode="cover" onError={() => setImageFailed(true)} />
          ) : (
            <View style={styles.horizontalPlaceholder}>
              <Ionicons name="image-outline" size={32} color={colors.textMuted} />
            </View>
          )}
          {canFavorite && (
            <TouchableOpacity
              style={styles.heartIconHorizontal}
              onPress={toggle}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('mobile.profile.favorites')}
              accessibilityState={{ selected: isFavorite }}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={18}
                color={isFavorite ? colors.error : colors.white}
              />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.horizontalInfo}>
          <Text style={styles.title} numberOfLines={2}>
            {listing.title}
          </Text>
          <Text style={styles.price}>{formatPrice(listing.price, listing.currency)}</Text>
        {!!specs && <Text style={styles.specs} numberOfLines={1}>{specs}</Text>}
          {listing.category?.name && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{listing.category.name}</Text>
            </View>
          )}
          {locationText ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {locationText}
              </Text>
            </View>
          ) : null}
          <Text style={styles.timeText}>{formatRelativeDate(listing.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.imageContainer}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" onError={() => setImageFailed(true)} />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={48} color={colors.textMuted} />
          </View>
        )}

        {listing.isFeatured && (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={10} color={colors.white} />
            <Text style={styles.featuredText}>{t('mobile.cards.featured')}</Text>
          </View>
        )}

        {canFavorite && (
          <TouchableOpacity
            style={styles.heartIcon}
            onPress={toggle}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('mobile.profile.favorites')}
            accessibilityState={{ selected: isFavorite }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite ? colors.error : colors.white}
            />
          </TouchableOpacity>
        )}

        {showStatus && (expired || listing.status !== 'ACTIVE') && (
          <View style={styles.statusBadge}>
            <Text style={styles.featuredText}>{status}</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {listing.title}
        </Text>
        <Text style={styles.price}>{formatPrice(listing.price, listing.currency)}</Text>
        {!!specs && <Text style={styles.specs} numberOfLines={1}>{specs}</Text>}

        {listing.category?.name && (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{listing.category.name}</Text>
          </View>
        )}

        <View style={styles.bottomRow}>
          {locationText ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {locationText}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Text style={styles.timeText}>{formatRelativeDate(listing.createdAt)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 160,
  },
  image: {
    width: '100%',
    height: 160,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },
  placeholder: {
    width: '100%',
    height: 160,
    backgroundColor: colors.muted,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.warning,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  featuredText: {
    ...typography.tiny,
    color: colors.white,
    fontWeight: 'bold',
  },
  statusBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.overlay,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  heartIcon: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.overlay,
    borderRadius: borderRadius.full,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartIconHorizontal: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    backgroundColor: colors.overlay,
    borderRadius: borderRadius.full,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    padding: spacing.md,
  },
  title: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  specs: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  price: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.muted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  categoryText: {
    ...typography.tiny,
    color: colors.textSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  timeText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  horizontalCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    marginBottom: spacing.md,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  horizontalImageContainer: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  horizontalImage: {
    width: 100,
    height: 100,
    borderTopLeftRadius: borderRadius.lg,
    borderBottomLeftRadius: borderRadius.lg,
  },
  horizontalPlaceholder: {
    width: 100,
    height: 100,
    backgroundColor: colors.muted,
    borderTopLeftRadius: borderRadius.lg,
    borderBottomLeftRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalInfo: {
    flex: 1,
    padding: spacing.sm,
    justifyContent: 'center',
  },
});

export default ListingCard;
