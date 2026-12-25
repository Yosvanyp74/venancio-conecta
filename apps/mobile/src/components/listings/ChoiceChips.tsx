import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { borderRadius, colors, spacing, typography } from '@/theme';

/** Opciones a la vista, en varias líneas. */
export default function ChoiceChips({ options, selected, onPress }: {
  options: { value: string; label: string }[];
  selected: string[];
  onPress: (value: string) => void;
}) {
  return (
    <View style={styles.row}>
      {options.map(({ value, label }) => {
        const active = selected.includes(value);
        return (
          <TouchableOpacity
            key={value}
            style={[styles.chip, active && styles.active]}
            onPress={() => onPress(value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: borderRadius.xl, backgroundColor: colors.backgroundSecondary, borderWidth: 1, borderColor: colors.border },
  active: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { ...typography.bodySmall, color: colors.text, fontWeight: '500' },
  textActive: { color: colors.white },
});
