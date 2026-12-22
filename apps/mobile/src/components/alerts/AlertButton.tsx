import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import AlertFormModal from '@/components/alerts/AlertFormModal';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { CreateAlertRequest } from '@/types';

/** Junto a una búsqueda o una lista (sobre todo si está vacía): «Avísame cuando publiquen algo así». */
export default function AlertButton({ initial }: { initial: Partial<CreateAlertRequest> }) {
  const { t } = useTranslation();
  const requireAuth = useRequireAuth();
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity style={styles.button} onPress={() => requireAuth(() => setOpen(true))} accessibilityRole="button">
        <Ionicons name="notifications-outline" size={18} color={colors.primary} />
        <Text style={styles.text}>{t(initial.kind === 'JOB' ? 'mobile.alerts.ctaJob' : 'mobile.alerts.ctaListing')}</Text>
      </TouchableOpacity>
      <AlertFormModal visible={open} onClose={() => setOpen(false)} initial={initial} />
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 44, marginHorizontal: spacing.md, marginVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.primary },
  text: { ...typography.bodySmall, fontWeight: '600', color: colors.primary },
});
