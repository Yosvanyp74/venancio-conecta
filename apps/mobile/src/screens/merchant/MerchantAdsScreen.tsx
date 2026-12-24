import React from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { merchantAdsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Card, SectionTitle } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { BANNER_PLACEMENTS } from '@/types';
import type { MerchantStackParamList } from '@/types/merchant';
import { formatDate, formatPrice } from '@/utils/format';

function Prices({ rows }: { rows: [string, string][] }) {
  return (
    <View>
      {rows.map(([label, price], i) => (
        <View key={label} style={[styles.row, i > 0 && styles.line]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.price}>{price}</Text>
        </View>
      ))}
    </View>
  );
}

/** Publicidad del negocio: resultados de sus banners y empleos destacados. Los precios solo salen si se vende en la app (`mobileAds`). */
export default function MerchantAdsScreen({ navigation }: StackScreenProps<MerchantStackParamList, 'MerchantAds'>) {
  const { t } = useTranslation();
  const tr = (key: string, options?: Record<string, unknown>) => t(`marketplace.ads.${key}`, options) as string;
  const { business } = useCurrentBusiness();
  const { data: ads, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'ads', business?.id],
    queryFn: () => merchantAdsApi.get(business!.id),
    enabled: !!business,
    staleTime: 0,
  });
  const active = ads?.enabled ? ads : null;
  const bannerPrices = active?.mobile ? (active.banners?.prices ?? null) : null;
  const jobPrices = active?.mobile ? (active.highlights?.prices?.job ?? null) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={tr('pageTitle')} />
      {isError && !ads ? (
        <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
      ) : !ads ? (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
      ) : !active ? (
        <Text style={[styles.muted, styles.off]}>{tr('off')}</Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
        >
          {active.banners && (
            <>
              <SectionTitle>{tr('bannersTitle')}</SectionTitle>
              {bannerPrices && (
                <Card style={{ gap: spacing.sm }}>
                  <Text style={styles.muted}>{tr('bannersText')}</Text>
                  <Prices rows={BANNER_PLACEMENTS.filter((p) => bannerPrices[p] > 0).map((p) => [tr(`placement.${p}`), tr('perWeek', { price: formatPrice(bannerPrices[p]) })])} />
                  {active.onlinePayment && <Button title={tr('orderTitle')} onPress={() => navigation.navigate('MerchantBannerForm')} />}
                </Card>
              )}
              {active.banners.items.map((b) => (
                <Card key={b.id} style={{ gap: spacing.xs }}>
                  <Image source={{ uri: b.image }} style={styles.image} resizeMode="cover" />
                  <Text style={styles.name}>{b.title}</Text>
                  <Text style={styles.muted}>{tr(`placement.${b.placement}`)} · {formatDate(b.startDate)} – {formatDate(b.endDate)}</Text>
                  {b.review === 'APPROVED' ? (
                    <Text style={styles.label}>{tr('views')}: {b.impressions} · {tr('clicks')}: {b.clicks}</Text>
                  ) : (
                    <Text style={[styles.muted, { color: b.review === 'REJECTED' ? colors.error : colors.secondaryDark }]}>
                      {tr(`review.${b.review}`)}{b.rejectReason ? `: ${b.rejectReason}` : ''}
                    </Text>
                  )}
                </Card>
              ))}
              {!active.banners.items.length && <Text style={styles.muted}>{tr('noBanners')}</Text>}
            </>
          )}

          {active.highlights && (
            <>
              <SectionTitle>{tr('jobsTitle')}</SectionTitle>
              {jobPrices && (
                <Card style={{ gap: spacing.sm }}>
                  <Text style={styles.muted}>{tr('jobsText')}</Text>
                  <Prices rows={jobPrices.filter((p) => p.price > 0).map((p) => [tr('days', { count: p.days }), formatPrice(p.price)])} />
                  {active.onlinePayment && <Button variant="outline" title={tr('chooseFromJobs')} onPress={() => navigation.navigate('MerchantJobs')} />}
                </Card>
              )}
              {active.highlights.jobs.map((j) => (
                <Card key={j.id}>
                  <Text style={styles.name}>{j.title}</Text>
                  <Text style={styles.muted}>{tr('until', { date: formatDate(j.featuredUntil) })}</Text>
                </Card>
              ))}
              {!active.highlights.jobs.length && <Text style={styles.muted}>{tr('noJobs')}</Text>}
            </>
          )}

          {!active.onlinePayment && (bannerPrices || jobPrices) && (
            <Text style={[styles.muted, { marginTop: spacing.md }]} selectable>
              {active.contactEmail ? `${tr('contact')} ${active.contactEmail}` : tr('noContact')}
            </Text>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  off: { padding: spacing.lg, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  label: { ...typography.bodySmall, color: colors.text, flexShrink: 1 },
  price: { ...typography.bodySmall, fontWeight: '700', color: colors.text },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  muted: { ...typography.bodySmall, color: colors.textSecondary },
  image: { width: '100%', aspectRatio: 3, borderRadius: borderRadius.md, backgroundColor: colors.muted },
});
