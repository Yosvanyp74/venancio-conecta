import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useNow, useUtilities } from '@/hooks/useUtilities';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { dutiesNow } from '@/types';
import { callPhone } from '@/utils/contact';
import { formatDayTime } from '@/utils/format';

/** Tarjeta de Inicio: la farmacia de guardia de ahora y el acceso a Utilidad pública. */
export default function UtilitiesCard({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const now = useNow();
  const { data } = useUtilities();
  // Si falla la carga o no hay guardia cargada, queda el acceso: nunca se enseña una farmacia que no toca.
  const duty = data ? dutiesNow(data.duties, now)[0] : undefined;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8} accessibilityRole="button">
      <View style={styles.icon}>
        <Ionicons name={duty ? 'medkit-outline' : 'information-circle-outline'} size={24} color={colors.secondaryDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{t(duty ? 'mobile.utilities.pharmacyNow' : 'mobile.utilities.title')}</Text>
        <Text style={styles.name} numberOfLines={1}>{duty ? duty.pharmacy.name : t('mobile.utilities.cardHint')}</Text>
        {duty && <Text style={styles.hint}>{t('mobile.utilities.until', { date: formatDayTime(duty.endsAt) })}</Text>}
      </View>
      {duty?.pharmacy.phone ? (
        <TouchableOpacity
          style={styles.call}
          onPress={() => callPhone(duty.pharmacy.phone!)}
          accessibilityRole="button"
          accessibilityLabel={t('mobile.utilities.callTo', { name: duty.pharmacy.name })}
        >
          <Ionicons name="call" size={20} color={colors.white} />
        </TouchableOpacity>
      ) : (
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.secondary,
    backgroundColor: colors.warningLight,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  label: { ...typography.caption, fontWeight: '600', color: colors.secondaryDark },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  hint: { ...typography.caption, color: colors.textSecondary },
  call: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
