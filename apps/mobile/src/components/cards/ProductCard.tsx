import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { ProductHit } from '@/types';

/** Producto del catálogo de un negocio, con quién lo vende. */
const ProductCard: React.FC<{ product: ProductHit; onPress: () => void }> = ({ product, onPress }) => {
  const { t } = useTranslation();
  const soldOut = product.trackStock && product.stock <= 0;
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7} accessibilityRole="button">
      {product.images[0] ? (
        <Image source={{ uri: product.images[0] }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name="cube-outline" size={24} color={colors.textMuted} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.price}>
          {formatPrice(Number(product.price))}
          <Text style={styles.unit}> / {t(`marketplace.unit.${product.unit}`)}</Text>
        </Text>
        <View style={styles.seller}>
          <Ionicons name="storefront-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.sellerName} numberOfLines={1}>{product.business.name}</Text>
        </View>
        {soldOut && <Text style={styles.soldOut}>{t('marketplace.catalog.soldOut')}</Text>}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.sm, ...shadows.sm },
  image: { width: 80, height: 80, borderRadius: borderRadius.md },
  placeholder: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, justifyContent: 'center', gap: 2 },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  price: { ...typography.body, fontWeight: '700', color: colors.text },
  unit: { ...typography.caption, fontWeight: '400', color: colors.textSecondary },
  seller: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sellerName: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  soldOut: { ...typography.caption, color: colors.error, fontWeight: '600' },
});

export default ProductCard;
