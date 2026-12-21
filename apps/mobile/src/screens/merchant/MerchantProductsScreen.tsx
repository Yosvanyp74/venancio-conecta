import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantProductsApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import SearchBar from '@/components/common/SearchBar';
import { Fab } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { MerchantProduct, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantProducts'>;

export default function MerchantProductsScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const businessId = business!.id;

  const { data = [], isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'products', businessId],
    queryFn: () => merchantProductsApi.list(businessId),
  });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['merchant', 'products', businessId] });
    queryClient.invalidateQueries({ queryKey: ['merchant', 'summary'] });
  };
  const onError = (e: unknown) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action'));

  const stock = useMutation({ mutationFn: ({ id, delta }: { id: string; delta: number }) => merchantProductsApi.adjustStock(id, delta), onSuccess: invalidate, onError });
  const toggle = useMutation({ mutationFn: (p: MerchantProduct) => merchantProductsApi.update(p.id, { isActive: !p.isActive }), onSuccess: invalidate, onError });
  const remove = useMutation({ mutationFn: (id: string) => merchantProductsApi.remove(id), onSuccess: invalidate, onError });

  const confirmDelete = (p: MerchantProduct) =>
    Alert.alert(t('common.actions.delete'), t('marketplace.merchant.products.confirmDelete', { name: p.name }), [
      { text: t('mobile.common.cancel'), style: 'cancel' },
      { text: t('common.actions.delete'), style: 'destructive', onPress: () => remove.mutate(p.id) },
    ]);

  const filtered = data.filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.products')} />
      <View style={{ padding: spacing.md, paddingBottom: 0 }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder={t('marketplace.merchant.products.search')} />
      </View>
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : isError ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: spacing.md, paddingBottom: 96, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={48} color={colors.textMuted} />
              <Text style={styles.name}>{t('marketplace.merchant.products.empty')}</Text>
              <Text style={styles.muted}>{t('marketplace.merchant.products.emptyHint')}</Text>
            </View>
          }
          renderItem={({ item: p }) => (
            <View style={[styles.card, !p.isActive && { opacity: 0.6 }]}>
              <TouchableOpacity style={styles.main} onPress={() => navigation.navigate('MerchantProductForm', { id: p.id })}>
                {p.images[0] ? <Image source={{ uri: p.images[0] }} style={styles.img} /> : <View style={[styles.img, styles.noImg]}><Ionicons name="image-outline" size={22} color={colors.textMuted} /></View>}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name} numberOfLines={2}>{p.isFeatured ? '★ ' : ''}{p.name}</Text>
                  <Text style={styles.price}>{formatPrice(Number(p.price))} <Text style={styles.muted}>/ {t(`marketplace.unit.${p.unit}`)}</Text></Text>
                  {p.section ? <Text style={styles.muted}>{p.section}</Text> : null}
                </View>
              </TouchableOpacity>
              <View style={styles.actions}>
                {p.trackStock ? (
                  <View style={styles.stepper}>
                    <TouchableOpacity disabled={p.stock <= 0} onPress={() => stock.mutate({ id: p.id, delta: -1 })} style={styles.step} accessibilityLabel="-1">
                      <Ionicons name="remove" size={18} color={p.stock <= 0 ? colors.textMuted : colors.primary} />
                    </TouchableOpacity>
                    <Text style={[styles.stock, p.stock <= 3 && { color: colors.error }]}>{p.stock}</Text>
                    <TouchableOpacity onPress={() => stock.mutate({ id: p.id, delta: 1 })} style={styles.step} accessibilityLabel="+1">
                      <Ionicons name="add" size={18} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text style={styles.muted}>{t('marketplace.merchant.products.unlimited')}</Text>
                )}
                <View style={{ flex: 1 }} />
                <TouchableOpacity onPress={() => toggle.mutate(p)} style={styles.step} accessibilityLabel={t('marketplace.merchant.products.active')}>
                  <Ionicons name={p.isActive ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => confirmDelete(p)} style={styles.step} accessibilityLabel={t('common.actions.delete')}>
                  <Ionicons name="trash-outline" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
      <Fab label={t('marketplace.merchant.products.new')} onPress={() => navigation.navigate('MerchantProductForm', {})} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.sm, ...shadows.sm },
  main: { flexDirection: 'row', gap: spacing.md },
  img: { width: 64, height: 64, borderRadius: borderRadius.md },
  noImg: { backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  price: { ...typography.bodySmall, fontWeight: '700', color: colors.primaryDark },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.borderLight, paddingTop: spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: borderRadius.full },
  step: { padding: 8 },
  stock: { minWidth: 28, textAlign: 'center', fontWeight: '700', color: colors.text },
});
