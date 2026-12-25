import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { reportsApi } from '@/api/reports';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { REPORT_REASONS, type ReportType } from '@/types';

type Props = { visible: boolean; onClose: () => void } & ({ jobId: string; listingId?: never } | { listingId: string; jobId?: never });

/** Denunciar un empleo o un anuncio: motivo y, si se quiere, un comentario. Lo revisa el equipo en el panel. */
export default function ReportModal({ visible, jobId, listingId, onClose }: Props) {
  const { t } = useTranslation();
  const [type, setType] = useState<ReportType | null>(null);
  const [comment, setComment] = useState('');

  const send = useMutation({
    mutationFn: () =>
      reportsApi.create({ type: type!, reason: t(`mobile.report.types.${type}`), description: comment.trim() || undefined, jobId, listingId }),
    onSuccess: () => {
      setType(null);
      setComment('');
      onClose();
      Alert.alert(t('mobile.report.sentTitle'), t('mobile.report.sent'));
    },
    onError: (e: any) =>
      Alert.alert(t('mobile.common.error'), e?.response?.status === 409 ? t('mobile.report.already') : apiErrorMessage(e) ?? t('mobile.report.failed')),
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t(listingId ? 'mobile.report.listingTitle' : 'mobile.report.title')}</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.actions.close')}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          {REPORT_REASONS.map((option) => (
            <TouchableOpacity
              key={option}
              style={styles.option}
              onPress={() => setType(option)}
              accessibilityRole="radio"
              accessibilityState={{ checked: type === option }}
            >
              <Ionicons name={type === option ? 'radio-button-on' : 'radio-button-off'} size={22} color={colors.primary} />
              <Text style={styles.optionText}>{t(`mobile.report.types.${option}`)}</Text>
            </TouchableOpacity>
          ))}
          <View style={{ height: spacing.sm }} />
          <Input label={t('mobile.report.comment')} value={comment} onChangeText={setComment} multiline maxLength={1000} />
          <Button title={t('common.actions.submit')} onPress={() => send.mutate()} disabled={!type} loading={send.isPending} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  title: { ...typography.h3, color: colors.text },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  optionText: { ...typography.body, color: colors.text, flex: 1 },
});
