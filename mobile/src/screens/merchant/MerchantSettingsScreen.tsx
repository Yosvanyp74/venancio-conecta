import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantBusinessApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import ImagePickerField from '@/components/merchant/ImagePickerField';
import { Card, SectionTitle, SwitchRow } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { colors, spacing, typography } from '@/theme';
import type { MerchantBusiness, OpeningDay } from '@/types/merchant';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
type Day = (typeof DAYS)[number];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toNum = (s: string) => (s === '' ? undefined : Number(s.replace(',', '.')));

function initialHours(hours: MerchantBusiness['openingHours']): Record<Day, OpeningDay> {
  return Object.fromEntries(DAYS.map((d) => [d, hours?.[d] ?? { open: '08:00', close: '18:00', closed: d === 'sunday' }])) as Record<Day, OpeningDay>;
}

function Settings({ business }: { business: MerchantBusiness }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [market, setMarket] = useState({
    acceptsOrders: business.acceptsOrders,
    hasPickup: business.hasPickup,
    hasDelivery: business.hasDelivery,
    deliveryFee: business.deliveryFee != null ? String(Number(business.deliveryFee)) : '',
    minOrderValue: business.minOrderValue != null ? String(Number(business.minOrderValue)) : '',
    deliveryRadiusKm: business.deliveryRadiusKm != null ? String(business.deliveryRadiusKm) : '',
    preparationMinutes: business.preparationMinutes != null ? String(business.preparationMinutes) : '',
  });
  const [hours, setHours] = useState(initialHours(business.openingHours));
  const [profile, setProfile] = useState({
    name: business.name,
    description: business.description ?? '',
    phone: business.phone,
    whatsapp: business.whatsapp ?? '',
    email: business.email ?? '',
    website: business.website ?? '',
    instagram: business.instagram ?? '',
    facebook: business.facebook ?? '',
    address: business.address,
  });
  const [logo, setLogo] = useState<string[]>(business.logo ? [business.logo] : []);
  const [cover, setCover] = useState<string[]>(business.coverImage ? [business.coverImage] : []);

  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) => merchantBusinessApi.update(business.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'businesses'] });
      Alert.alert(t('mobile.common.success'), t('marketplace.merchant.settings.saved'));
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const saveMarket = () => {
    if (market.acceptsOrders && !market.hasPickup && !market.hasDelivery) {
      Alert.alert(t('mobile.common.error'), t('marketplace.merchant.settings.needMode'));
      return;
    }
    save.mutate({
      acceptsOrders: market.acceptsOrders,
      hasPickup: market.hasPickup,
      hasDelivery: market.hasDelivery,
      deliveryFee: toNum(market.deliveryFee),
      minOrderValue: toNum(market.minOrderValue),
      deliveryRadiusKm: toNum(market.deliveryRadiusKm),
      preparationMinutes: toNum(market.preparationMinutes),
    });
  };

  const saveHours = () => {
    const bad = DAYS.find((d) => !hours[d].closed && (!TIME.test(hours[d].open) || !TIME.test(hours[d].close)));
    if (bad) {
      Alert.alert(t('mobile.common.error'), `${t(`mobile.enums.day.${bad}`)}: ${t('marketplace.merchant.mobile.timeFormat')}`);
      return;
    }
    save.mutate({ openingHours: hours });
  };

  const saveProfile = () => {
    if (profile.name.trim().length < 2 || !profile.phone.trim() || !profile.address.trim()) {
      Alert.alert(t('mobile.common.error'), t('marketplace.merchant.mobile.required', { field: `${t('marketplace.merchant.settings.name')}, ${t('marketplace.merchant.settings.address')}` }));
      return;
    }
    save.mutate({
      name: profile.name.trim(),
      description: profile.description,
      phone: profile.phone.trim(),
      whatsapp: profile.whatsapp || undefined,
      email: profile.email || undefined,
      website: profile.website || undefined,
      instagram: profile.instagram || undefined,
      facebook: profile.facebook || undefined,
      address: profile.address.trim(),
      ...(logo[0] ? { logo: logo[0] } : {}),
      ...(cover[0] ? { coverImage: cover[0] } : {}),
    });
  };

  const setM = (k: keyof typeof market, v: string | boolean) => setMarket((m) => ({ ...m, [k]: v }));
  const setP = (k: keyof typeof profile) => (v: string) => setProfile((p) => ({ ...p, [k]: v }));
  const setDay = (d: Day, patch: Partial<OpeningDay>) => setHours((h) => ({ ...h, [d]: { ...h[d], ...patch } }));

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <SectionTitle>{t('marketplace.merchant.settings.ordersTitle')}</SectionTitle>
      <Card>
        <Text style={styles.hint}>{t('marketplace.merchant.settings.ordersHint')}</Text>
        {business.status !== 'VERIFIED' && <Text style={styles.warn}>{t('marketplace.merchant.settings.needsVerification')}</Text>}
        <SwitchRow label={t('marketplace.merchant.settings.acceptsOrders')} value={market.acceptsOrders} onChange={(v) => setM('acceptsOrders', v)} />
        <SwitchRow label={t('marketplace.orderType.PICKUP')} value={market.hasPickup} onChange={(v) => setM('hasPickup', v)} />
        <SwitchRow label={t('marketplace.orderType.DELIVERY')} value={market.hasDelivery} onChange={(v) => setM('hasDelivery', v)} />
        <Input label={t('marketplace.catalog.deliveryFee')} value={market.deliveryFee} onChangeText={(v) => setM('deliveryFee', v)} keyboardType="decimal-pad" />
        <Input label={`${t('marketplace.catalog.minOrder')} (R$)`} value={market.minOrderValue} onChangeText={(v) => setM('minOrderValue', v)} keyboardType="decimal-pad" />
        <Input label={t('marketplace.merchant.settings.radius')} value={market.deliveryRadiusKm} onChangeText={(v) => setM('deliveryRadiusKm', v)} keyboardType="decimal-pad" />
        <Input label={t('marketplace.merchant.settings.prepMinutes')} value={market.preparationMinutes} onChangeText={(v) => setM('preparationMinutes', v)} keyboardType="number-pad" />
        <Button title={t('common.actions.save')} onPress={saveMarket} loading={save.isPending} />
      </Card>

      <SectionTitle>{t('marketplace.merchant.settings.hoursTitle')}</SectionTitle>
      <Card>
        {DAYS.map((d) => (
          <View key={d} style={styles.dayRow}>
            <Text style={styles.day}>{t(`mobile.enums.day.${d}`)}</Text>
            {hours[d].closed ? (
              <Text style={[styles.hint, { flex: 1 }]}>{t('marketplace.merchant.settings.closed')}</Text>
            ) : (
              <View style={styles.times}>
                <TextInput style={styles.time} value={hours[d].open} onChangeText={(v) => setDay(d, { open: v })} placeholder="08:00" maxLength={5} keyboardType="numbers-and-punctuation" />
                <Text style={styles.hint}>–</Text>
                <TextInput style={styles.time} value={hours[d].close} onChangeText={(v) => setDay(d, { close: v })} placeholder="18:00" maxLength={5} keyboardType="numbers-and-punctuation" />
              </View>
            )}
            <Switch value={!hours[d].closed} onValueChange={(open) => setDay(d, { closed: !open })} trackColor={{ true: colors.primary, false: colors.border }} />
          </View>
        ))}
        <Button title={t('common.actions.save')} onPress={saveHours} loading={save.isPending} />
      </Card>

      <SectionTitle>{t('marketplace.merchant.settings.profileTitle')}</SectionTitle>
      <Card>
        <Text style={styles.label}>{t('marketplace.merchant.settings.logo')}</Text>
        <ImagePickerField value={logo} onChange={setLogo} folder="businesses" max={1} />
        <Text style={[styles.label, { marginTop: spacing.md }]}>{t('marketplace.merchant.settings.cover')}</Text>
        <ImagePickerField value={cover} onChange={setCover} folder="businesses" max={1} size={120} />
        <View style={{ height: spacing.md }} />
        <Input label={t('marketplace.merchant.settings.name')} value={profile.name} onChangeText={setP('name')} maxLength={120} />
        <Input label={t('marketplace.merchant.products.description')} value={profile.description} onChangeText={setP('description')} multiline maxLength={2000} style={{ minHeight: 70, textAlignVertical: 'top' }} />
        <Input label={t('marketplace.merchant.mobile.phone')} value={profile.phone} onChangeText={setP('phone')} keyboardType="phone-pad" />
        <Input label="WhatsApp" value={profile.whatsapp} onChangeText={setP('whatsapp')} keyboardType="phone-pad" />
        <Input label={t('mobile.common.email')} value={profile.email} onChangeText={setP('email')} keyboardType="email-address" autoCapitalize="none" />
        <Input label={t('marketplace.merchant.settings.website')} value={profile.website} onChangeText={setP('website')} keyboardType="url" autoCapitalize="none" />
        <Input label="Instagram" value={profile.instagram} onChangeText={setP('instagram')} autoCapitalize="none" />
        <Input label="Facebook" value={profile.facebook} onChangeText={setP('facebook')} autoCapitalize="none" />
        <Input label={t('marketplace.merchant.settings.address')} value={profile.address} onChangeText={setP('address')} />
        <Button title={t('common.actions.save')} onPress={saveProfile} loading={save.isPending} />
      </Card>
    </ScrollView>
  );
}

export default function MerchantSettingsScreen() {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.nav.settings')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* key: al cambiar de negocio el formulario se recrea con sus datos */}
        {business && <Settings key={business.id} business={business} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  hint: { ...typography.caption, color: colors.textSecondary },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  warn: { ...typography.bodySmall, color: colors.secondaryDark, backgroundColor: colors.warningLight, padding: spacing.sm, borderRadius: 8, marginVertical: spacing.sm },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56 },
  day: { width: 84, ...typography.bodySmall, color: colors.text },
  times: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  time: { flex: 1, textAlign: 'center', paddingVertical: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 8, color: colors.text, ...typography.bodySmall },
});
