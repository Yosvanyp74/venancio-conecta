import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';

/** Fila de filtros tipo píldora (estados, pestañas). */
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <TouchableOpacity
            key={o.value || 'all'}
            onPress={() => onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function SwitchRow({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <View style={styles.switchRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.switchLabel}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

/** Botón redondo flotante para "nuevo". */
export function Fab({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <TouchableOpacity style={styles.fab} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name="add" size={28} color={colors.white} />
    </TouchableOpacity>
  );
}

export function StatTile({ icon, title, value, hint, highlight, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; value: string | number; hint?: string; highlight?: boolean; onPress?: () => void }) {
  const Wrapper: any = onPress ? TouchableOpacity : View;
  return (
    <Wrapper onPress={onPress} style={[styles.tile, highlight && styles.tileHighlight]}>
      <Ionicons name={icon} size={20} color={highlight ? colors.secondaryDark : colors.primary} />
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  // Un ScrollView crece por defecto: sin esto la fila ocuparía parte del alto de la pantalla.
  chipsRow: { flexGrow: 0, flexShrink: 0 },
  chips: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  switchLabel: { ...typography.body, color: colors.text },
  hint: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.sm, ...shadows.sm },
  sectionTitle: { ...typography.h3, color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm },
  fab: { position: 'absolute', right: spacing.md, bottom: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.lg },
  tile: { flex: 1, minWidth: '45%', backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, gap: 2, ...shadows.sm },
  tileHighlight: { backgroundColor: colors.warningLight },
  tileTitle: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  tileValue: { ...typography.h3, color: colors.text },
});
