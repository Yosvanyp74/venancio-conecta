import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantCouponsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { colors, spacing, typography } from '@/theme';
import type { CouponType, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantCouponForm'>;
const TYPES: CouponType[] = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING', 'BUY_X_GET_Y'];
const isoDay = (offsetDays: number) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
const toNum = (s: string) => Number(s.replace(',', '.'));
const validDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export default function MerchantCouponFormScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('PERCENTAGE');
  const [value, setValue] = useState('10');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [maxUsage, setMaxUsage] = useState('');
  const [perUser, setPerUser] = useState('1');
  const [start, setStart] = useState(isoDay(0));
  const [end, setEnd] = useState(isoDay(30));
  const [terms, setTerms] = useState('');
  const [error, setError] = useState('');
  const needsValue = type === 'PERCENTAGE' || type === 'FIXED_AMOUNT';

  const create = useMutation({
    mutationFn: () =>
      merchantCouponsApi.create({
        businessId: business!.id,
        title: title.trim(),
        code: code.trim().toUpperCase(),
        type,
        discountValue: needsValue ? toNum(value) : 0,
        minPurchase: minPurchase ? toNum(minPurchase) : undefined,
        maxDiscount: maxDiscount ? toNum(maxDiscount) : undefined,
        maxUsage: maxUsage ? Number(maxUsage) : undefined,
        maxUsagePerUser: Number(perUser) || 1,
        startDate: new Date(`${start}T00:00:00`).toISOString(),
        endDate: new Date(`${end}T23:59:59`).toISOString(),
        terms: terms.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'coupons', business!.id] });
      navigation.goBack();
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const req = (field: string) => setError(t('marketplace.merchant.mobile.required', { field }));
    if (title.trim().length < 3) return req(t('marketplace.merchant.coupons.title'));
    if (code.trim().length < 3) return req(t('marketplace.merchant.coupons.code'));
    if (needsValue && (!value || Number.isNaN(toNum(value)) || toNum(value) <= 0)) return req(t('marketplace.merchant.coupons.value'));
    if (!validDay(start)) return req(t('marketplace.merchant.coupons.start'));
    if (!validDay(end) || end < start) return req(t('marketplace.merchant.coupons.end'));
    setError('');
    create.mutate();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.coupons.new')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Input label={t('marketplace.merchant.coupons.title')} value={title} onChangeText={setTitle} maxLength={100} />
          <Input label={t('marketplace.merchant.coupons.code')} value={code} onChangeText={(s) => setCode(s.toUpperCase())} autoCapitalize="characters" maxLength={30} />
          <Text style={styles.label}>{t('marketplace.merchant.coupons.type')}</Text>
          <Chips value={type} onChange={setType} options={TYPES.map((x) => ({ value: x, label: t(`marketplace.couponType.${x}`) }))} />
          {needsValue && <Input label={`${t('marketplace.merchant.coupons.value')} ${type === 'PERCENTAGE' ? '(%)' : '(R$)'}`} value={value} onChangeText={setValue} keyboardType="decimal-pad" />}
          <Input label={t('marketplace.merchant.coupons.minPurchase')} value={minPurchase} onChangeText={setMinPurchase} keyboardType="decimal-pad" />
          {type === 'PERCENTAGE' && <Input label={t('marketplace.merchant.coupons.maxDiscount')} value={maxDiscount} onChangeText={setMaxDiscount} keyboardType="decimal-pad" />}
          <Input label={t('marketplace.merchant.coupons.maxUsage')} value={maxUsage} onChangeText={setMaxUsage} keyboardType="number-pad" />
          <Input label={t('marketplace.merchant.coupons.maxUsagePerUser')} value={perUser} onChangeText={setPerUser} keyboardType="number-pad" />
          <Input label={`${t('marketplace.merchant.coupons.start')} (AAAA-MM-DD)`} value={start} onChangeText={setStart} autoCapitalize="none" maxLength={10} />
          <Input label={`${t('marketplace.merchant.coupons.end')} (AAAA-MM-DD)`} value={end} onChangeText={setEnd} autoCapitalize="none" maxLength={10} />
          <Input label={t('marketplace.merchant.coupons.terms')} value={terms} onChangeText={setTerms} multiline maxLength={500} style={{ minHeight: 60, textAlignVertical: 'top' }} />
          <Text style={styles.hint}>{t('marketplace.merchant.coupons.ordersHint')}</Text>
          <Button title={t('common.actions.save')} onPress={submit} loading={create.isPending} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  label: { ...typography.bodySmall, color: colors.textSecondary },
  hint: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: 8, marginBottom: spacing.md },
});
