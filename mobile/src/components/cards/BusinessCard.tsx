import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { Business, BusinessType } from '@/types';

const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  [BusinessType.RESTAURANT]: 'Restaurante',
  [BusinessType.RETAIL]: 'Comercio',
  [BusinessType.SERVICE]: 'Servicio',
  [BusinessType.PROFESSIONAL]: 'Profesional',
  [BusinessType.ENTERTAINMENT]: 'Entretenimiento',
  [BusinessType.HEALTH]: 'Salud',
  [BusinessType.EDUCATION]: 'Educación',
  [BusinessType.OTHER]: 'Otro',
};

interface BusinessCardProps {
  business: Business;
  onPress: () => void;
}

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

const BusinessCard: React.FC<BusinessCardProps> = ({ business, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {business.logo ? (
        <Image source={{ uri: business.logo }} style={styles.logo} resizeMode="cover" />
      ) : (
        <View style={[styles.logo, styles.logoPlaceholder]}>
          <Ionicons name="business-outline" size={28} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {business.name}
          </Text>
          {business.verifiedAt && (
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={colors.primary}
              style={styles.verifiedIcon}
            />
          )}
        </View>

        <Text style={styles.typeLabel}>
          {BUSINESS_TYPE_LABELS[business.businessType] || business.businessType}
        </Text>

        <View style={styles.cityRow}>
          <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
          <Text style={styles.cityText} numberOfLines={1}>
            {business.city}
          </Text>
        </View>

        <View style={styles.ratingRow}>
          <View style={styles.stars}>{renderStars(business.averageRating)}</View>
          <Text style={styles.ratingNumber}>{business.averageRating.toFixed(1)}</Text>
          <Text style={styles.reviewsCount}>({business.totalReviews})</Text>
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
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
  },
  logoPlaceholder: {
    backgroundColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  verifiedIcon: {
    marginLeft: spacing.xs,
  },
  typeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: spacing.xs,
  },
  cityText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: 4,
  },
  stars: {
    flexDirection: 'row',
    gap: 1,
  },
  ratingNumber: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  reviewsCount: {
    ...typography.caption,
    color: colors.textMuted,
  },
});

export default BusinessCard;
