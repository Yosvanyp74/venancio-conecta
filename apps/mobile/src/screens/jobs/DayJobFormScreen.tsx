import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { dayJobsApi } from '@/api/jobs';
import { apiErrorMessage } from '@/api/marketplace';
import Button from '@/components/common/Button';
import DateTimeField from '@/components/common/DateTimeField';
import ErrorState from '@/components/common/ErrorState';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { SwitchRow } from '@/components/merchant/ui';
import { colors, spacing, typography } from '@/theme';
import type { DayJobRequest, Job, ProfileStackParamList } from '@/types';
import { toDayKey } from '@/utils/format';

type Props = StackScreenProps<ProfileStackParamList, 'DayJobForm'>;

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(12, 0, 0, 0);
  return d;
}

function Form({ job, onDone }: { job?: Job; onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // Al volver a publicar uno que ya pasó se proponen fechas nuevas.
  const keepsDates = !!job?.startDate && !!job.endDate && toDayKey(new Date(job.endDate)) >= toDayKey(new Date());
  const [title, setTitle] = useState(job?.title ?? '');
  const [description, setDescription] = useState(job?.description ?? '');
  const [start, setStart] = useState(keepsDates ? new Date(job!.startDate!) : tomorrow());
  const [end, setEnd] = useState(keepsDates ? new Date(job!.endDate!) : tomorrow());
  const [positions, setPositions] = useState(String(job?.positions ?? 1));
  const [toAgree, setToAgree] = useState(!!job && !job.salaryMin);
  const [pay, setPay] = useState(job?.salaryMin ? String(Number(job.salaryMin)) : '');
  const [location, setLocation] = useState(job?.location ?? '');
  const [meals, setMeals] = useState(job?.includesMeals ?? false);
  const [transport, setTransport] = useState(job?.includesTransport ?? false);
  const [error, setError] = useState('');

  const changeStart = (next: Date) => {
    setStart(next);
    if (end < next) setEnd(next);
  };

  const save = useMutation({
    mutationFn: (data: DayJobRequest) => (job ? dayJobsApi.update(job.id, data) : dayJobsApi.create(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dayJobs'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      if (job) queryClient.invalidateQueries({ queryKey: ['job', job.id] });
      onDone();
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.dayJobs.saveFailed')),
  });

  const submit = () => {
    const req = (field: string) => setError(t('marketplace.merchant.mobile.required', { field }));
    const people = Number(positions);
    const amount = Number(pay.replace(',', '.'));
    if (title.trim().length < 3) return req(t('mobile.dayJobs.title'));
    if (description.trim().length < 10) return req(t('mobile.dayJobs.description'));
    if (toDayKey(end) < toDayKey(start)) return setError(t('mobile.dayJobs.endBeforeStart'));
    if (!(Number.isInteger(people) && people >= 1 && people <= 200)) return req(t('mobile.dayJobs.positions'));
    if (!toAgree && !(amount >= 1)) return req(t('mobile.dayJobs.pay'));
    if (!location.trim()) return req(t('mobile.dayJobs.location'));
    setError('');
    save.mutate({
      title: title.trim(),
      description: description.trim(),
      startDate: toDayKey(start),
      endDate: toDayKey(end),
      positions: people,
      dailyPay: toAgree ? null : Math.round(amount * 100) / 100,
      location: location.trim(),
      includesMeals: meals,
      includesTransport: transport,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Input label={t('mobile.dayJobs.title')} placeholder={t('mobile.dayJobs.titlePlaceholder')} value={title} onChangeText={setTitle} maxLength={120} />
      <Input
        label={t('mobile.dayJobs.description')}
        placeholder={t('mobile.dayJobs.descriptionPlaceholder')}
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={4000}
        style={{ minHeight: 100, textAlignVertical: 'top' }}
      />
      <DateTimeField mode="date" label={t('mobile.dayJobs.firstDay')} value={start} onChange={changeStart} minimumDate={keepsDates ? undefined : new Date()} />
      <DateTimeField mode="date" label={t('mobile.dayJobs.lastDay')} value={end} onChange={setEnd} minimumDate={start} />
      <Input label={t('mobile.dayJobs.positions')} value={positions} onChangeText={setPositions} keyboardType="number-pad" maxLength={3} />
      <SwitchRow label={t('mobile.dayJobs.payToAgree')} value={toAgree} onChange={setToAgree} />
      {!toAgree && <Input label={t('mobile.dayJobs.pay')} value={pay} onChangeText={setPay} keyboardType="decimal-pad" maxLength={8} />}
      <SwitchRow label={t('mobile.dayJobs.meals')} value={meals} onChange={setMeals} />
      <SwitchRow label={t('mobile.dayJobs.transport')} value={transport} onChange={setTransport} />
      <Input label={t('mobile.dayJobs.location')} placeholder={t('mobile.dayJobs.locationPlaceholder')} value={location} onChangeText={setLocation} maxLength={120} />
      <Text style={styles.hint}>{t('mobile.dayJobs.formNotice')}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={job ? t('common.actions.save') : t('common.actions.publish')} onPress={submit} loading={save.isPending} style={{ marginTop: spacing.md }} />
    </ScrollView>
  );
}

export default function DayJobFormScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const id = route.params?.id;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dayJobs', 'mine'],
    queryFn: dayJobsApi.mine,
    enabled: !!id,
  });
  const job = id ? data?.find((j) => j.id === id) : undefined;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t(id ? 'mobile.dayJobs.edit' : 'mobile.dayJobs.new')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {id && isLoading ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : id && (isError || !job) ? (
          <ErrorState onRetry={refetch} />
        ) : (
          // popTo: también si se llegó desde Empleos o desde «Publicar anuncio».
          <Form job={job} onDone={() => navigation.popTo('MyDayJobs')} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  hint: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: 8, marginTop: spacing.md },
});
