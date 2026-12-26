import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography } from '@/theme';
import { openStatusLabel, type OpenStatus } from '@/types';

/** «Aberto · até 18:00». No sale si el negocio no publicó su horario. */
export default function OpenBadge({ status }: { status?: OpenStatus | null }) {
  const { t } = useTranslation();
  const label = openStatusLabel(status, t);
  if (!label) return null;
  const color = status!.isOpen ? colors.primary : colors.textSecondary;
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { ...typography.caption, fontWeight: '600', flexShrink: 1 },
});
