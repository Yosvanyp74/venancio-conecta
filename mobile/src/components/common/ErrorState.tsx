import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
}

// Aviso de error visible con acción de reintento; sustituye a los fallos silenciosos.
export default function ErrorState({ message, onRetry, compact }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.container, compact && styles.compact]} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={compact ? 20 : 32} color={colors.error} />
      <Text style={styles.message}>{message ?? t('mobile.common.loadError')}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.retry} onPress={onRetry}>
          <Text style={styles.retryText}>{t('mobile.common.retry')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    margin: spacing.md,
    backgroundColor: colors.errorLight,
    borderRadius: borderRadius.lg,
  },
  compact: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm },
  message: { ...typography.bodySmall, color: colors.text, textAlign: 'center', flexShrink: 1 },
  retry: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.error,
  },
  retryText: { ...typography.bodySmall, color: colors.error, fontWeight: '600' },
});
