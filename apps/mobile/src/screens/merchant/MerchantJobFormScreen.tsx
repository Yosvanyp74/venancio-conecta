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
const toNum = (s: string) => Number(s.replace(',', '.'));

export default function MerchantJobFormScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<JobType>('FULL_TIME');
  const [location, setLocation] = useState(business?.city ?? '');
  const [isRemote, setIsRemote] = useState(false);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [positions, setPositions] = useState('1');
  const [error, setError] = useState('');

  const create = useMutation({
    mutationFn: () =>
      merchantJobsApi.create({
        businessId: business!.id,
        title: title.trim(),
        description: description.trim(),
        type,
        location: location.trim(),
        isRemote,
        salaryMin: salaryMin ? toNum(salaryMin) : undefined,
        salaryMax: salaryMax ? toNum(salaryMax) : undefined,
        positions: Number(positions) || 1,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchant', 'jobs', business!.id] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] }); // lista pública de Empleos
      navigation.popTo('MerchantJobs'); // también si se llegó desde Empleos
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const submit = () => {
    const req = (field: string) => setError(t('marketplace.merchant.mobile.required', { field }));
    if (title.trim().length < 3) return req(t('marketplace.merchant.jobs.title'));
    if (description.trim().length < 10) return req(t('marketplace.merchant.jobs.description'));
    if (!location.trim()) return req(t('marketplace.merchant.jobs.location'));
    setError('');
    create.mutate();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.merchant.jobs.new')} />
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
          <Button title={t('common.actions.publish')} onPress={submit} loading={create.isPending} style={{ marginTop: spacing.md }} />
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
