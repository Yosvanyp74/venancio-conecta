import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { merchantJobsApi } from '@/api/merchant';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Chips, SwitchRow } from '@/components/merchant/ui';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { colors, spacing, typography } from '@/theme';
import type { JobType, MerchantStackParamList } from '@/types/merchant';

type Props = StackScreenProps<MerchantStackParamList, 'MerchantJobForm'>;
const TYPES: JobType[] = ['FULL_TIME', 'PART_TIME', 'FREELANCE', 'CONTRACT', 'INTERNSHIP'];
/** Importe guardado («2500.00») como texto del campo. */
const numText = (value?: string | number | null) => (value == null ? '' : String(Number(value)));
const toNum = (s: string) => Number(s.replace(',', '.'));

export default function MerchantJobFormScreen({ navigation, route }: Props) {
  const job = route.params?.job;
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(job?.title ?? '');
  const [description, setDescription] = useState(job?.description ?? '');
  const [type, setType] = useState<JobType>(job?.type ?? 'FULL_TIME');
  const [location, setLocation] = useState(job?.location ?? business?.city ?? '');
  const [isRemote, setIsRemote] = useState(job?.isRemote ?? false);
  const [salaryMin, setSalaryMin] = useState(numText(job?.salaryMin));
  const [salaryMax, setSalaryMax] = useState(numText(job?.salaryMax));
  const [positions, setPositions] = useState(String(job?.positions ?? 1));
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: () => {
      const data = {
        title: title.trim(),
        description: description.trim(),
        type,
        location: location.trim(),
        isRemote,
        positions: Number(positions) || 1,
      };
      // Al editar, un salario vacío se quita.
      const amount = (text: string) => (text.trim() ? toNum(text) : job ? null : undefined);
      const salary = { salaryMin: amount(salaryMin), salaryMax: amount(salaryMax) };
      return job
        ? merchantJobsApi.update(job.id, { ...data, ...salary })
        : merchantJobsApi.create({ businessId: business!.id, ...data, ...salary });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'jobs', business!.id] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] }); // lista pública de Empleos
      if (job) queryClient.invalidateQueries({ queryKey: ['job', job.id] });
      navigation.popTo('MerchantJobs'); // también si se llegó desde Empleos
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const req = (field: string) => setError(t('marketplace.merchant.mobile.required', { field }));
    if (title.trim().length < 3) return req(t('marketplace.merchant.jobs.title'));
    if (description.trim().length < 10) return req(t('marketplace.merchant.jobs.description'));
    if (!location.trim()) return req(t('marketplace.merchant.jobs.location'));
    if ([salaryMin, salaryMax].some((s) => s.trim() && !(toNum(s) >= 0))) return setError(t('marketplace.merchant.jobs.badSalary'));
    if (salaryMin.trim() && salaryMax.trim() && toNum(salaryMax) < toNum(salaryMin)) return setError(t('marketplace.merchant.jobs.salaryOrder'));
    setError('');
    save.mutate();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t(job ? 'marketplace.merchant.jobs.edit' : 'marketplace.merchant.jobs.new')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Input label={t('marketplace.merchant.jobs.title')} value={title} onChangeText={setTitle} maxLength={120} />
          <Input label={t('marketplace.merchant.jobs.description')} value={description} onChangeText={setDescription} multiline maxLength={4000} style={{ minHeight: 100, textAlignVertical: 'top' }} />
          <Text style={styles.label}>{t('marketplace.merchant.jobs.type')}</Text>
          <Chips value={type} onChange={setType} options={TYPES.map((x) => ({ value: x, label: t(`mobile.enums.jobType.${x}`) }))} />
          <Input label={t('marketplace.merchant.jobs.location')} value={location} onChangeText={setLocation} maxLength={120} />
          <SwitchRow label={t('marketplace.merchant.mobile.remote')} value={isRemote} onChange={setIsRemote} />
          <Input label={t('marketplace.merchant.jobs.salaryMin')} value={salaryMin} onChangeText={setSalaryMin} keyboardType="decimal-pad" />
          <Input label={t('marketplace.merchant.jobs.salaryMax')} value={salaryMax} onChangeText={setSalaryMax} keyboardType="decimal-pad" />
          <Input label={t('marketplace.merchant.jobs.positions')} value={positions} onChangeText={setPositions} keyboardType="number-pad" />
          <Button title={t(job ? 'common.actions.save' : 'common.actions.publish')} onPress={submit} loading={save.isPending} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  label: { ...typography.bodySmall, color: colors.textSecondary },
  error: { ...typography.bodySmall, color: colors.error, backgroundColor: colors.errorLight, padding: spacing.sm, borderRadius: 8, marginBottom: spacing.md },
});
