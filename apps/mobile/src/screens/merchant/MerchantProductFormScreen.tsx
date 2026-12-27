import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantProductsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import ImagePickerField from '@/components/merchant/ImagePickerField';
import { Chips, SwitchRow } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { colors, spacing, typography } from '@/theme';
import type { ProductKind } from '@/types';
import type { MerchantProduct, MerchantStackParamList, ProductInput, ProductUnit } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantProductForm'>;
const UNITS: ProductUnit[] = ['UN', 'KG', 'G', 'L', 'ML', 'PCT', 'CX'];

// Acepta "12,50" y "12.50".
const toNum = (s: string) => Number(s.replace(',', '.'));

function Form({ product, sections, businessId, onDone }: { product?: MerchantProduct; sections: string[]; businessId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ProductKind | ''>(product?.kind ?? '');
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [section, setSection] = useState(product?.section ?? '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [price, setPrice] = useState(product ? String(Number(product.price)) : '');
  const [compareAt, setCompareAt] = useState(product?.compareAtPrice ? String(Number(product.compareAtPrice)) : '');
  const [unit, setUnit] = useState<ProductUnit>(product?.unit ?? 'UN');
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [trackStock, setTrackStock] = useState(product?.trackStock ?? true);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: (data: ProductInput) => (product ? merchantProductsApi.update(product.id, data) : merchantProductsApi.create(businessId, data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'products', businessId] });
      queryClient.invalidateQueries({ queryKey: ['merchant', 'summary'] });
      onDone();
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const p = toNum(price);
    const c = compareAt ? toNum(compareAt) : null;
    if (!kind) return setError(t('marketplace.merchant.products.kindRequired'));
    if (name.trim().length < 2) return setError(t('marketplace.merchant.mobile.required', { field: t('marketplace.merchant.products.name') }));
    if (!price || Number.isNaN(p) || p < 0) return setError(t('marketplace.merchant.mobile.required', { field: t('marketplace.merchant.products.price') }));
    if (c !== null && (Number.isNaN(c) || c <= p)) return setError(t('marketplace.merchant.products.compareAtError'));
    setError('');
    save.mutate({
      kind,
      name: name.trim(),
      description: description.trim() || undefined,
      section: section.trim() || undefined,
      sku: sku.trim() || undefined,
      price: p,
      compareAtPrice: c,
      unit,
      stock: Math.max(0, Math.trunc(Number(stock) || 0)),
      trackStock,
      images,
      isActive,
      isFeatured,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.label}>{t('marketplace.merchant.products.photos')}</Text>
      <ImagePickerField value={images} onChange={setImages} folder="products" />
      <View style={{ height: spacing.md }} />
      <Input label={t('marketplace.merchant.products.name')} value={name} onChangeText={setName} maxLength={120} />
      <Text style={styles.label}>{t('marketplace.merchant.products.kind')}</Text>
      <Chips value={kind} onChange={setKind} options={(['FOOD','GOODS','SERVICE'] as const).map(value=>({value,label:t(`marketplace.productKind.${value}`)}))} />
      <Text style={styles.label}>{t('marketplace.merchant.products.kindHint')}</Text>
      <Input label={t('marketplace.merchant.products.description')} value={description} onChangeText={setDescription} multiline maxLength={2000} style={{ minHeight: 70, textAlignVertical: 'top' }} />
      <Input label={t('marketplace.merchant.products.section')} value={section} onChangeText={setSection} maxLength={60} placeholder={t('marketplace.merchant.products.sectionPlaceholder')} />
      {sections.length > 0 && <Chips value={section} onChange={setSection} options={sections.map((s) => ({ value: s, label: s }))} />}
      <Input label="SKU" value={sku} onChangeText={setSku} maxLength={60} autoCapitalize="characters" />
      <Input label={t('marketplace.merchant.products.price')} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      <Input label={t('marketplace.merchant.products.compareAt')} value={compareAt} onChangeText={setCompareAt} keyboardType="decimal-pad" />
      <Text style={styles.label}>{t('marketplace.merchant.products.unit')}</Text>
      <Chips value={unit} onChange={setUnit} options={UNITS.map((u) => ({ value: u, label: t(`marketplace.unit.${u}`) }))} />
      <View style={{ height: spacing.sm }} />
      <SwitchRow label={t('marketplace.merchant.products.trackStock')} value={trackStock} onChange={setTrackStock} />
      {trackStock && <Input label={t('marketplace.merchant.products.stock')} value={stock} onChangeText={setStock} keyboardType="number-pad" />}
      <SwitchRow label={t('marketplace.merchant.products.active')} value={isActive} onChange={setIsActive} />
      <SwitchRow label={t('marketplace.merchant.products.featured')} value={isFeatured} onChange={setIsFeatured} />
      <Button title={t('common.actions.save')} onPress={submit} loading={save.isPending} style={{ marginTop: spacing.md }} />
    </ScrollView>
  );
}

export default function MerchantProductFormScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const id = route.params?.id;
  // Mismo caché que la lista: el producto se busca ahí en vez de pedirlo otra vez.
  const { data: products, isLoading } = useQuery({
    queryKey: ['merchant', 'products', business!.id],
    queryFn: () => merchantProductsApi.list(business!.id),
  });
  const product = products?.find((p) => p.id === id);
  const sections = Array.from(new Set((products ?? []).map((p) => p.section).filter(Boolean) as string[])).sort();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={id ? t('marketplace.merchant.products.edit') : t('marketplace.merchant.products.new')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {isLoading ? <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} /> : <Form product={product} sections={sections} businessId={business!.id} onDone={() => navigation.goBack()} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: 8, marginBottom: spacing.md },
});
