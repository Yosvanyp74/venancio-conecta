import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { alertsApi } from '@/api/alerts';
import { categoriesApi } from '@/api/categories';
import { apiErrorMessage } from '@/api/marketplace';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Chips, SwitchRow } from '@/components/merchant/ui';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { rootCategories, type AlertKind, type CreateAlertRequest } from '@/types';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Lo que la persona estaba buscando. */
  initial?: Partial<Pick<CreateAlertRequest, 'kind' | 'keyword' | 'categoryId' | 'dailyOnly'>>;
}

/** «Avísame cuando publiquen…» */
export default function AlertFormModal({ visible, onClose, initial }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<AlertKind>('JOB');
  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [dailyOnly, setDailyOnly] = useState(false);
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => categoriesApi.getAll() });

  useEffect(() => {
    if (!visible) return;
    setKind(initial?.kind ?? 'JOB');
    setKeyword(initial?.keyword ?? '');
    setCategoryId(initial?.categoryId ?? '');
    setDailyOnly(!!initial?.dailyOnly);
    setMaxPrice('');
    // Solo al abrir: después manda lo que se escriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const isJob = kind === 'JOB';
  const price = Number(maxPrice.replace(',', '.'));
  const badPrice = !isJob && !!maxPrice.trim() && !(price >= 1);
  // Una subcategoría que venía de la pantalla anterior también tiene que verse elegida.
  const preset = categories?.find((c) => c.id === initial?.categoryId && c.parentId);
  const options = [...(preset ? [preset] : []), ...rootCategories(categories)];

  const save = useMutation({
    mutationFn: () =>
      alertsApi.create({
        kind,
        keyword: keyword.trim() || undefined,
        ...(isJob ? { dailyOnly } : { categoryId: categoryId || undefined, maxPrice: maxPrice.trim() ? price : undefined }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      onClose();
      Alert.alert(t('mobile.alerts.savedTitle'), t('mobile.alerts.saved'));
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.alerts.saveFailed')),
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('mobile.alerts.formTitle')}</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.actions.close')} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.body}>
            <View style={styles.bleed}>
              <Chips<AlertKind>
                options={[
                  { value: 'JOB', label: t('mobile.alerts.kind.JOB') },
                  { value: 'LISTING', label: t('mobile.alerts.kind.LISTING') },
                ]}
                value={kind}
                onChange={setKind}
              />
            </View>
            <Input
              label={t('mobile.alerts.keyword')}
              placeholder={t(isJob ? 'mobile.alerts.keywordJob' : 'mobile.alerts.keywordListing')}
              value={keyword}
              onChangeText={setKeyword}
              maxLength={60}
            />
            {isJob ? (
              <>
                <SwitchRow label={t('mobile.alerts.dailyOnly')} value={dailyOnly} onChange={setDailyOnly} />
                {!keyword.trim() && <Text style={styles.hint}>{t('mobile.alerts.anyJobHint')}</Text>}
              </>
            ) : (
              <>
                <Text style={styles.label}>{t('mobile.alerts.category')}</Text>
                <View style={styles.bleed}>
                  <Chips
                    options={[{ value: '', label: t('mobile.alerts.anyCategory') }, ...options.map((c) => ({ value: c.id, label: c.name }))]}
                    value={categoryId}
                    onChange={setCategoryId}
                  />
                </View>
                <Input
                  label={t('mobile.alerts.maxPrice')}
                  placeholder="20000"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  keyboardType="decimal-pad"
                  error={badPrice ? t('mobile.alerts.badPrice') : undefined}
                />
              </>
            )}
          </ScrollView>
          <Button
            title={t('mobile.alerts.save')}
            onPress={() => save.mutate()}
            loading={save.isPending}
            disabled={badPrice || (!isJob && !keyword.trim() && !categoryId)}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { maxHeight: '90%', backgroundColor: colors.white, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  body: { flexGrow: 0, marginBottom: spacing.sm },
  // Las filas de píldoras llegan hasta el borde de la hoja.
  bleed: { marginHorizontal: -spacing.md },
  label: { ...typography.bodySmall, fontWeight: '600', color: colors.text },
  hint: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm },
});
