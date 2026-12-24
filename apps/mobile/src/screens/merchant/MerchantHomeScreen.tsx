import React, { useState } from 'react';
import { ActivityIndicator, Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { merchantAdsApi, merchantOrdersApi, merchantPlanApi } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import { Card, SectionTitle, StatTile } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { useMerchantStore } from '@/store/merchantStore';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantHome'>;

const LINKS: { icon: keyof typeof Ionicons.glyphMap; key: string; screen: keyof MerchantStackParamList }[] = [
  { icon: 'receipt-outline', key: 'orders', screen: 'MerchantOrders' },
  { icon: 'cube-outline', key: 'products', screen: 'MerchantProducts' },
  { icon: 'ticket-outline', key: 'coupons', screen: 'MerchantCoupons' },
  { icon: 'briefcase-outline', key: 'jobs', screen: 'MerchantJobs' },
  { icon: 'calendar-outline', key: 'events', screen: 'MerchantEvents' },
  { icon: 'settings-outline', key: 'settings', screen: 'MerchantSettings' },
];

export default function MerchantHomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business, businesses } = useCurrentBusiness();
  const select = useMerchantStore((s) => s.select);
  const [picker, setPicker] = useState(false);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['merchant', 'summary', business?.id],
    queryFn: () => merchantOrdersApi.summary(business!.id),
    enabled: !!business,
  });

  const { data: plan } = useQuery({
    queryKey: ['merchant', 'plan', business?.id],
    queryFn: () => merchantPlanApi.get(business!.id),
    enabled: !!business,
  });

  const { data: ads } = useQuery({
    queryKey: ['merchant', 'ads', business?.id],
    queryFn: () => merchantAdsApi.get(business!.id),
    enabled: !!business,
  });

  if (!business) return null;
  // Con los planes o la publicidad apagados no hay nada que ver. Si no se vende en la app, solo la ve quien ya tiene algo publicado.
  const showAds = !!ads?.enabled && (ads.mobile || !!ads.banners?.items.length || !!ads.highlights?.jobs.length);
  const links: typeof LINKS = [
    ...LINKS,
    ...(showAds ? [{ icon: 'megaphone-outline', key: 'ads', screen: 'MerchantAds' } as const] : []),
    ...(plan?.enabled ? [{ icon: 'diamond-outline', key: 'plan', screen: 'MerchantPlan' } as const] : []),
  ];
  const max = Math.max(1, ...(data?.series.slice(-14).map((d) => d.revenue) ?? [1]));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={{ flex: 1 }} disabled={businesses.length < 2} onPress={() => setPicker(true)} accessibilityRole="button">
          <Text style={styles.panel}>{t('marketplace.merchant.panelLabel')}</Text>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{business.name}</Text>
            {businesses.length > 1 && <Ionicons name="chevron-down" size={18} color={colors.text} />}
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}>
        {business.status !== 'VERIFIED' && (
          <View style={[styles.banner, { backgroundColor: colors.warningLight }]}>
            <Ionicons name="alert-circle-outline" size={20} color={colors.secondaryDark} />
            <Text style={styles.bannerText}>{t(`marketplace.merchant.dashboard.status.${business.status}`, { reason: business.rejectionReason ?? '' })}</Text>
          </View>
        )}
        {business.status === 'VERIFIED' && !business.acceptsOrders && (
          <TouchableOpacity style={[styles.banner, { backgroundColor: colors.primarySoft }]} onPress={() => navigation.navigate('MerchantSettings')}>
            <Ionicons name="bag-handle-outline" size={20} color={colors.primaryDark} />
            <Text style={styles.bannerText}>
              {t('marketplace.merchant.dashboard.ordersDisabled')} <Text style={{ fontWeight: '700' }}>{t('marketplace.merchant.dashboard.enableOrders')}</Text>
            </Text>
          </TouchableOpacity>
        )}

        {isLoading ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : isError || !data ? (
          <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
        ) : (
          <>
            <View style={styles.tiles}>
              <StatTile
                icon="time-outline"
                title={t('marketplace.merchant.dashboard.pending')}
                value={data.orders.pending}
                hint={t('marketplace.merchant.dashboard.inProgress', { count: data.orders.active })}
                highlight={data.orders.pending > 0}
                onPress={() => navigation.navigate('MerchantOrders')}
              />
              <StatTile icon="cash-outline" title={t('marketplace.merchant.dashboard.today')} value={formatPrice(data.orders.todayRevenue)} hint={t('marketplace.merchant.dashboard.ordersCount', { count: data.orders.todayCount })} />
              <StatTile icon="receipt-outline" title={t('marketplace.merchant.dashboard.last30')} value={formatPrice(data.orders.last30Revenue)} hint={t('marketplace.merchant.dashboard.averageTicket', { value: formatPrice(data.orders.averageTicket) })} />
              <StatTile
                icon="cube-outline"
                title={t('marketplace.merchant.dashboard.products')}
                value={data.products.active}
                hint={t('marketplace.merchant.dashboard.lowStock', { count: data.products.lowStock })}
                highlight={data.products.lowStock > 0}
                onPress={() => navigation.navigate('MerchantProducts')}
              />
            </View>

            <SectionTitle>{t('marketplace.merchant.dashboard.salesChart')}</SectionTitle>
            <Card>
              <View style={styles.chart}>
                {data.series.slice(-14).map((d) => (
                  <View key={d.date} style={styles.barWrap}>
                    <View style={[styles.bar, { height: Math.max(2, (d.revenue / max) * 90) }]} />
                    <Text style={styles.barLabel}>{d.date.slice(8, 10)}</Text>
                  </View>
                ))}
              </View>
            </Card>

            <SectionTitle>{t('marketplace.merchant.dashboard.topProducts')}</SectionTitle>
            <Card>
              {data.topProducts.length === 0 ? (
                <Text style={styles.muted}>{t('marketplace.merchant.dashboard.noSales')}</Text>
              ) : (
                data.topProducts.map((p, i) => (
                  <View key={p.name} style={styles.topRow}>
                    <Text style={styles.rank}>{i + 1}</Text>
                    <Text style={styles.topName} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.muted}>{p.quantity} · {formatPrice(p.revenue)}</Text>
                  </View>
                ))
              )}
            </Card>
          </>
        )}

        <SectionTitle>{t('marketplace.merchant.actions')}</SectionTitle>
        <Card style={{ padding: 0 }}>
          {links.map((l, i) => (
            <TouchableOpacity key={l.key} style={[styles.link, i > 0 && styles.linkBorder]} onPress={() => navigation.navigate(l.screen as any)}>
              <Ionicons name={l.icon} size={22} color={colors.primary} />
              <Text style={styles.linkText}>{t(`marketplace.merchant.nav.${l.key}`)}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Card>
      </ScrollView>

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setPicker(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('marketplace.merchant.switchBusiness')}</Text>
            {businesses.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={styles.sheetRow}
                onPress={() => {
                  select(b.id);
                  setPicker(false);
                }}
              >
                <Text style={[styles.linkText, b.id === business.id && { color: colors.primary, fontWeight: '700' }]}>{b.name}</Text>
                {b.id === business.id && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.white },
  panel: { ...typography.caption, color: colors.secondaryDark, fontWeight: '600' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: { ...typography.h3, color: colors.text, flexShrink: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, borderRadius: borderRadius.lg, marginBottom: spacing.sm },
  bannerText: { ...typography.bodySmall, color: colors.text, flex: 1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 112 },
  barWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: 10, borderRadius: 3, backgroundColor: colors.primary },
  barLabel: { fontSize: 9, color: colors.textMuted },
  muted: { ...typography.caption, color: colors.textSecondary },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  rank: { width: 22, height: 22, borderRadius: 11, textAlign: 'center', lineHeight: 22, backgroundColor: colors.primarySoft, color: colors.primaryDark, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
  topName: { ...typography.bodySmall, color: colors.text, flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  linkBorder: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  linkText: { ...typography.body, color: colors.text, flex: 1 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.md, paddingBottom: spacing.xl },
  sheetTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
});
