import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantAdsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import DateTimeField from '@/components/common/DateTimeField';
import ErrorState from '@/components/common/ErrorState';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import ImagePickerField from '@/components/merchant/ImagePickerField';
import { Chips } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { BANNER_PLACEMENTS } from '@/types';
import type { BannerPlacement } from '@/types';
import type { MerchantStackParamList } from '@/types/merchant';
import { formatPrice, toDayKey } from '@/utils/format';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantBannerForm'>;
const WEEKS = ['1', '2', '3', '4', '8', '12'] as const;

function Form({ businessId, prices, onOpened }: { businessId: string; prices: Record<BannerPlacement, number>; onOpened: (id: string) => void }) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.ads.${key}`, options) as string;
  const places = BANNER_PLACEMENTS.filter((p) => prices[p] > 0);
  const [image, setImage] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [placement, setPlacement] = useState<BannerPlacement>(places[0]);
  const [firstDay, setFirstDay] = useState(new Date());
  const [weeks, setWeeks] = useState<(typeof WEEKS)[number]>('1');
  const [error, setError] = useState('');

  const open = useMutation({
    mutationFn: merchantAdsApi.buyBanner,
    onSuccess: ({ id }) => onOpened(id),
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const typed = link.trim();
    const url = typed ? `https://${typed.replace(/^https?:\/\//i, '')}` : null;
    if (!image[0]) return setError(tr('needsImage'));
    if (title.trim().length < 2) return setError(t('marketplace.merchant.mobile.required', { field: tr('name') }));
    if (url && !/^https:\/\/[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(url)) return setError(tr('badLink'));
    setError('');
    open.mutate({ businessId, image: image[0], title: title.trim(), link: url, placement, firstDay: toDayKey(firstDay), weeks: Number(weeks) });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>{tr('image')}</Text>
      <ImagePickerField value={image} onChange={setImage} folder="banners" max={1} aspectRatio={3} />
      <Text style={styles.hint}>{tr('imageHint')}</Text>
      <View style={{ height: spacing.md }} />
      <Input label={tr('name')} value={title} onChangeText={setTitle} maxLength={80} />
      <Input label={tr('link')} value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={490} placeholder="https://" />
      <Text style={styles.hint}>{tr('linkHintApp')}</Text>

      <Text style={[styles.label, styles.gap]}>{tr('where')}</Text>
      <View style={styles.chips}>
        <Chips value={placement} onChange={setPlacement} options={places.map((p) => ({ value: p, label: tr(`placement.${p}`) }))} />
      </View>
      <Text style={styles.hint}>{tr('perWeek', { price: formatPrice(prices[placement]) })}</Text>

      <Text style={[styles.label, styles.gap]}>{tr('duration')}</Text>
      <View style={styles.chips}>
        <Chips value={weeks} onChange={setWeeks} options={WEEKS.map((w) => ({ value: w, label: tr('weeks', { count: Number(w) }) }))} />
      </View>
      <DateTimeField label={tr('firstDay')} value={firstDay} onChange={setFirstDay} minimumDate={new Date()} mode="date" />

      <Text style={styles.note}>{tr('reviewHint')}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={`${t('marketplace.payments.continue')} · ${formatPrice(prices[placement] * Number(weeks))}`} onPress={submit} loading={open.isPending} style={{ marginTop: spacing.md }} />
      <Text style={[styles.hint, { marginTop: spacing.sm }]}>{t('marketplace.payments.methods')}</Text>
    </ScrollView>
  );
}

/** El comercio prepara su banner y lo paga. Sale cuando la administración lo aprueba. */
export default function MerchantBannerFormScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const { data: ads, isError, refetch } = useQuery({
    queryKey: ['merchant', 'ads', business?.id],
    queryFn: () => merchantAdsApi.get(business!.id),
    enabled: !!business,
  });
  const prices = ads?.enabled && ads.mobile && ads.onlinePayment ? ads.banners?.prices : null;
  const sold = !!prices && BANNER_PLACEMENTS.some((p) => prices[p] > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.ads.orderTitle')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {isError && !ads ? (
          <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
        ) : !ads || !business ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : !sold ? (
          <Text style={styles.off}>{t('marketplace.ads.off')}</Text>
        ) : (
          // `replace`: al volver del pago se llega a Publicidad y no a un formulario ya pagado.
          <Form key={business.id} businessId={business.id} prices={prices!} onOpened={(id) => navigation.replace('Payment', { id })} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  off: { ...typography.bodySmall, color: colors.textSecondary, padding: spacing.lg, textAlign: 'center' },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  gap: { marginTop: spacing.md, marginBottom: 0 },
  // Los filtros traen su propio margen lateral.
  chips: { marginHorizontal: -spacing.md },
  hint: { ...typography.caption, color: colors.textSecondary },
  note: { ...typography.bodySmall, color: colors.text, backgroundColor: colors.warningLight, padding: spacing.md, borderRadius: borderRadius.md, overflow: 'hidden', marginTop: spacing.sm },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: borderRadius.md, overflow: 'hidden', marginTop: spacing.md },
});
