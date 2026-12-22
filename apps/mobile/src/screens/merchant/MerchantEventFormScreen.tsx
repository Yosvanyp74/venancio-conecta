import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { eventsApi } from '@/api/events';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantEventsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import DateTimeField from '@/components/common/DateTimeField';
import ErrorState from '@/components/common/ErrorState';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import ImagePickerField from '@/components/merchant/ImagePickerField';
import { SwitchRow } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { colors, spacing, typography } from '@/theme';
import type { Event } from '@/types';
import type { MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantEventForm'>;
const HOUR = 60 * 60 * 1000;
const toNum = (s: string) => Number(s.replace(',', '.'));

/** Mañana a las 19:00: un punto de partida razonable. */
function defaultStart() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(19, 0, 0, 0);
  return d;
}

function Form({ event, businessId, onDone }: { event?: Event; businessId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [cover, setCover] = useState<string[]>(event?.coverImage ? [event.coverImage] : []);
  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [start, setStart] = useState(event ? new Date(event.startDate) : defaultStart());
  const [hasEnd, setHasEnd] = useState(!!event && new Date(event.endDate) > new Date(event.startDate));
  const [end, setEnd] = useState(hasEnd ? new Date(event!.endDate) : new Date(start.getTime() + 2 * HOUR));
  const [isOnline, setIsOnline] = useState(event?.isOnline ?? false);
  const [location, setLocation] = useState(event && !event.isOnline ? event.location : '');
  const [address, setAddress] = useState(event?.address ?? '');
  const [link, setLink] = useState(event?.onlineLink ?? '');
  const [isFree, setIsFree] = useState(event?.isFree ?? true);
  const [price, setPrice] = useState(event?.price ? String(Number(event.price)) : '');
  const [capacity, setCapacity] = useState(event?.maxAttendees ? String(event.maxAttendees) : '');
  const [error, setError] = useState('');

  // Al mover el inicio, el fin conserva la duración.
  const changeStart = (next: Date) => {
    setEnd(new Date(end.getTime() + next.getTime() - start.getTime()));
    setStart(next);
  };

  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      event ? merchantEventsApi.update(event.id, data) : merchantEventsApi.create({ ...data, businessId, type: 'PUBLIC' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'events', businessId] });
      queryClient.invalidateQueries({ queryKey: ['events'] }); // listas públicas
      if (event) queryClient.invalidateQueries({ queryKey: ['event', event.id] });
      onDone();
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const req = (field: string) => setError(t('marketplace.merchant.mobile.required', { field }));
    const amount = toNum(price);
    const url = link.trim() && !/^https?:\/\//i.test(link.trim()) ? `https://${link.trim()}` : link.trim();
    if (title.trim().length < 3) return req(t('marketplace.merchant.events.title'));
    if (description.trim().length < 10) return req(t('marketplace.merchant.events.description'));
    if (start <= new Date() && start.getTime() !== new Date(event?.startDate ?? 0).getTime()) {
      return setError(t('marketplace.merchant.events.startPast'));
    }
    if (hasEnd && end <= start) return setError(t('marketplace.merchant.events.endBeforeStart'));
    if (!isOnline && !location.trim()) return req(t('marketplace.merchant.events.location'));
    if (isOnline && !url) return req(t('marketplace.merchant.events.link'));
    if (!isFree && !(amount > 0)) return req(t('marketplace.merchant.events.price'));
    if (capacity && !(Number.isInteger(Number(capacity)) && Number(capacity) > 0)) return req(t('marketplace.merchant.events.capacity'));
    setError('');
    save.mutate({
      title: title.trim(),
      description: description.trim(),
      coverImage: cover[0] ?? null,
      startDate: start.toISOString(),
      // Sin hora de fin, la API guarda fin = inicio.
      endDate: (hasEnd ? end : start).toISOString(),
      isOnline,
      location: isOnline ? 'Online' : location.trim(),
      address: isOnline ? null : address.trim() || null,
      onlineLink: isOnline ? url : null,
      isFree,
      price: isFree ? null : amount,
      maxAttendees: capacity ? Number(capacity) : null,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>{t('marketplace.merchant.events.cover')}</Text>
      <ImagePickerField value={cover} onChange={setCover} folder="events" max={1} />
      <View style={{ height: spacing.md }} />
      <Input label={t('marketplace.merchant.events.title')} value={title} onChangeText={setTitle} maxLength={200} />
      <Input label={t('marketplace.merchant.events.description')} value={description} onChangeText={setDescription} multiline maxLength={4000} style={{ minHeight: 100, textAlignVertical: 'top' }} />
      <DateTimeField label={t('marketplace.merchant.events.start')} value={start} onChange={changeStart} minimumDate={event ? undefined : new Date()} />
      <SwitchRow label={t('marketplace.merchant.events.hasEnd')} value={hasEnd} onChange={setHasEnd} />
      {hasEnd && <DateTimeField label={t('marketplace.merchant.events.end')} value={end} onChange={setEnd} minimumDate={start} />}
      <SwitchRow label={t('marketplace.merchant.events.online')} value={isOnline} onChange={setIsOnline} />
      {isOnline ? (
        <Input label={t('marketplace.merchant.events.link')} value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={500} />
      ) : (
        <>
          <Input label={t('marketplace.merchant.events.location')} value={location} onChangeText={setLocation} maxLength={120} placeholder={t('marketplace.merchant.events.locationPlaceholder')} />
          <Input label={t('marketplace.merchant.events.address')} value={address} onChangeText={setAddress} maxLength={200} />
        </>
      )}
      <SwitchRow label={t('marketplace.merchant.events.free')} value={isFree} onChange={setIsFree} />
      {!isFree && <Input label={t('marketplace.merchant.events.price')} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />}
      <Input label={t('marketplace.merchant.events.capacity')} value={capacity} onChangeText={setCapacity} keyboardType="number-pad" maxLength={6} />
      {!!event && event.currentAttendees > 0 && <Text style={styles.hint}>{t('marketplace.merchant.events.notifyHint')}</Text>}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={event ? t('common.actions.save') : t('common.actions.publish')} onPress={submit} loading={save.isPending} style={{ marginTop: spacing.md }} />
    </ScrollView>
  );
}

export default function MerchantEventFormScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const id = route.params?.id;
  const { data: event, isError, refetch } = useQuery({
    // Clave propia: el formulario debe abrirse con datos recién pedidos, no con los del detalle público.
    queryKey: ['merchant', 'event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: !!id,
    gcTime: 0,
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t(id ? 'marketplace.merchant.events.edit' : 'marketplace.merchant.events.new')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {id && isError && !event ? (
          <ErrorState message={t('marketplace.merchant.errors.load')} onRetry={refetch} />
        ) : id && !event ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : (
          // popTo: también si se llegó desde la lista pública de Eventos.
          <Form event={event} businessId={business!.id} onDone={() => navigation.popTo('MerchantEvents')} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  label: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  hint: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: 8, marginTop: spacing.md },
});
