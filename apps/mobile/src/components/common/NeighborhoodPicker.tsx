import React, { useEffect, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { citiesApi } from '@/api/cities';
import { useAuthStore } from '@/store/authStore';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface Props {
  value?: string | null;
  onChange: (value: string | undefined) => void;
  /** `chip`: filtro de una lista. `field`: campo de un formulario. */
  variant: 'chip' | 'field';
  label?: string;
}

/** Barrio de la ciudad. No aparece si la ciudad no tiene barrios cargados. */
export default function NeighborhoodPicker({ value, onChange, variant, label }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const mine = useAuthStore((s) => s.user?.neighborhood);
  const { data: city } = useQuery({ queryKey: ['city', 'current'], queryFn: citiesApi.current });
  const all = city?.neighborhoods ?? [];

  // Un barrio que la administración quitó ya no vale: la API lo rechazaría al publicar.
  const outdated = !!city && !!value && !city.neighborhoods.includes(value);
  useEffect(() => {
    if (outdated) onChange(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outdated]);

  if (all.length === 0) return null;

  const isChip = variant === 'chip';
  // El barrio propio va primero: es el que casi siempre se busca.
  const options: (string | undefined)[] = [undefined, ...(mine && all.includes(mine) ? [mine] : []), ...all.filter((n) => n !== mine)];
  const nameOf = (n?: string) => n ?? t(isChip ? 'mobile.neighborhood.all' : 'mobile.neighborhood.none');
  const active = isChip && !!value;

  return (
    <View>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity
        style={[isChip ? styles.chip : styles.field, active && styles.chipActive]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
      >
        {isChip && <Ionicons name="location-outline" size={16} color={active ? colors.white : colors.primary} />}
        <Text
          style={[isChip ? styles.chipText : styles.fieldText, active && { color: colors.white }, !isChip && !value && { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {value || t(isChip ? 'mobile.neighborhood.title' : 'mobile.neighborhood.choose')}
        </Text>
        <Ionicons name="chevron-down" size={isChip ? 14 : 20} color={active ? colors.white : colors.textSecondary} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.title}>{t('mobile.neighborhood.title')}</Text>
            <FlatList
              data={options}
              keyExtractor={(n) => n ?? 'all'}
              renderItem={({ item }) => {
                const selected = (value || undefined) === item;
                return (
                  <TouchableOpacity
                    style={styles.option}
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.optionText, selected && styles.optionActive]}>{nameOf(item)}</Text>
                    {!!item && item === mine && <Text style={styles.mine}>{t('mobile.neighborhood.mine')}</Text>}
                    {selected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.bodySmall, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.bodySmall, color: colors.text, maxWidth: 140 },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: spacing.md, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  fieldText: { ...typography.body, color: colors.text, flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.overlay },
  sheet: { maxHeight: '70%', borderRadius: borderRadius.lg, padding: spacing.md, backgroundColor: colors.white },
  title: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optionText: { ...typography.body, color: colors.text, flex: 1 },
  optionActive: { color: colors.primary, fontWeight: '600' },
  mine: { ...typography.caption, color: colors.textSecondary },
});
