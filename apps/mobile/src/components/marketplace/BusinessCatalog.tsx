import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { productsApi } from '@/api/marketplace';
import { useCartStore } from '@/store/cartStore';
import ErrorState from '@/components/common/ErrorState';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { Business, Product } from '@/types';

/** Catálogo de un negocio con pedidos online (se muestra como pestaña en BusinessDetail). */
export default function BusinessCatalog({ business, onRequestService }: { business: Business; onRequestService: (product: Product) => void }) {
  const { t } = useTranslation();
  const { business: cartBusiness, items, add, replaceWith, setQuantity, pruneServices } = useCartStore();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', business.id],
    queryFn: () => productsApi.byBusiness(business.id),
  });

  useEffect(() => {
    if (data?.data && pruneServices(data.data)) Alert.alert(t('marketplace.cart.title'), t('marketplace.cart.servicesRemoved'));
  }, [data, pruneServices, t]);

  const sections = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of data?.data ?? []) {
      const key = p.section || t('marketplace.catalog.otherSection');
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    return Array.from(map.entries());
  }, [data, t]);

  const handleAdd = (product: Product) => {
    if (product.kind === 'SERVICE') return;
    if (add(business, product)) return;
    Alert.alert(
      t('marketplace.cart.replaceTitle'),
      t('marketplace.cart.replaceConfirm', { current: cartBusiness?.name, next: business.name }),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        { text: t('marketplace.cart.replace'), style: 'destructive', onPress: () => replaceWith(business, product) },
      ],
    );
  };

  if (isLoading) return <ActivityIndicator style={{ margin: spacing.lg }} color={colors.primary} />;
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data?.data.length) {
    return (
      <View style={styles.empty}>
        <Ionicons name="cube-outline" size={40} color={colors.textMuted} />
        <Text style={styles.muted}>{t('marketplace.catalog.empty')}</Text>
      </View>
    );
  }

  const inThisCart = cartBusiness?.id === business.id ? items : [];
  const fee = Number(business.deliveryFee ?? 0);
  const min = Number(business.minOrderValue ?? 0);

  return (
    <View style={styles.container}>
      <View style={styles.chips}>
        {business.hasPickup !== false && <Text style={styles.chip}>{t('marketplace.orderType.PICKUP')}</Text>}
        {business.hasDelivery && (
          <Text style={styles.chip}>
            {t('marketplace.orderType.DELIVERY')} · {fee > 0 ? formatPrice(fee) : t('marketplace.catalog.freeDelivery')}
          </Text>
        )}
        {min > 0 && <Text style={styles.chipMuted}>{t('marketplace.catalog.minOrder')}: {formatPrice(min)}</Text>}
        {business.preparationMinutes ? (
          <Text style={styles.chipMuted}>{t('marketplace.catalog.prepTime', { minutes: business.preparationMinutes })}</Text>
        ) : null}
      </View>

      {sections.map(([section, products]) => (
        <View key={section} style={{ marginBottom: spacing.md }}>
          <Text style={styles.section}>{section}</Text>
          {products.map((product) => {
            const inCart = inThisCart.find((i) => i.productId === product.id);
            const soldOut = product.trackStock && product.stock <= 0;
            return (
              <View key={product.id} style={styles.card}>
                {product.images[0] ? (
                  <Image source={{ uri: product.images[0] }} style={styles.image} />
                ) : (
                  <View style={[styles.image, styles.imagePlaceholder]}>
                    <Ionicons name="cube-outline" size={24} color={colors.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{product.name}</Text>
                  {product.description ? (
                    <Text style={styles.muted} numberOfLines={2}>
                      {product.description}
                    </Text>
                  ) : null}
                  <View style={styles.row}>
                    <View>
                      <Text style={styles.price}>{formatPrice(Number(product.price))}</Text>
                      {product.kind !== 'SERVICE' && <Text style={styles.unit}>/ {t(`marketplace.unit.${product.unit}`)}</Text>}
                    </View>
                    {product.kind === 'SERVICE' ? (
                      <TouchableOpacity style={styles.addBtn} onPress={() => onRequestService(product)}>
                        <Ionicons name="chatbubble-outline" size={16} color={colors.white}/>
                        <Text style={styles.addText}>{t('marketplace.catalog.requestService')}</Text>
                      </TouchableOpacity>
                    ) : soldOut ? (
                      <Text style={styles.soldOut}>{t('marketplace.catalog.soldOut')}</Text>
                    ) : inCart ? (
                      <View style={styles.stepper}>
                        <TouchableOpacity onPress={() => setQuantity(product.id, inCart.quantity - 1)} style={styles.stepBtn} accessibilityLabel="-1">
                          <Ionicons name="remove" size={16} color={colors.primary} />
                        </TouchableOpacity>
                        <Text style={styles.qty}>{inCart.quantity}</Text>
                        <TouchableOpacity
                          onPress={() => setQuantity(product.id, inCart.quantity + 1)}
                          disabled={inCart.quantity >= inCart.maxQuantity}
                          style={[styles.stepBtn, inCart.quantity >= inCart.maxQuantity && { opacity: 0.3 }]}
                          accessibilityLabel="+1"
                        >
                          <Ionicons name="add" size={16} color={colors.primary} />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity style={styles.addBtn} onPress={() => handleAdd(product)}>
                        <Ionicons name="add" size={16} color={colors.white} />
                        <Text style={styles.addText}>{t('marketplace.catalog.add')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: { ...typography.caption, color: colors.primaryDark, backgroundColor: colors.primarySoft, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.full, overflow: 'hidden' },
  chipMuted: { ...typography.caption, color: colors.text, backgroundColor: colors.muted, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.full, overflow: 'hidden' },
  section: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  card: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.sm, marginBottom: spacing.sm, ...shadows.sm },
  image: { width: 80, height: 80, borderRadius: borderRadius.md },
  imagePlaceholder: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  muted: { ...typography.caption, color: colors.textSecondary },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: spacing.xs },
  price: { ...typography.body, fontWeight: '700', color: colors.text },
  unit: { ...typography.tiny, color: colors.textSecondary },
  soldOut: { ...typography.caption, color: colors.error, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stepBtn: { borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.full, padding: 4 },
  qty: { ...typography.body, minWidth: 20, textAlign: 'center' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm + 2, paddingVertical: 6, gap: 2 },
  addText: { ...typography.caption, color: colors.white, fontWeight: '600' },
});
