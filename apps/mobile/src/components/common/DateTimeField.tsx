import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatDate, formatDateTime } from '@/utils/format';

interface Props {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  /** `date`: solo el día. */
  mode?: 'date' | 'datetime';
}

/** Fecha y hora con el selector del sistema (en iPhone va integrado; en Android son dos diálogos). */
export default function DateTimeField({ label, value, onChange, minimumDate, mode = 'datetime' }: Props) {
  const { i18n } = useTranslation();

  const openAndroid = () => {
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      minimumDate,
      onChange: (dateEvent, day) => {
        if (dateEvent.type !== 'set' || !day) return;
        if (mode === 'date') {
          onChange(day);
          return;
        }
        DateTimePickerAndroid.open({
          value,
          mode: 'time',
          is24Hour: true,
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return;
            const result = new Date(day);
            result.setHours(time.getHours(), time.getMinutes(), 0, 0);
            onChange(result);
          },
        });
      },
    });
  };

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          minimumDate={minimumDate}
          locale={i18n.language?.startsWith('es') ? 'es' : 'pt-BR'}
          accentColor={colors.primary}
          themeVariant="light"
          onChange={(_, date) => {
            if (date) onChange(date);
          }}
        />
      ) : (
        <TouchableOpacity style={styles.button} onPress={openAndroid} accessibilityRole="button">
          <Text style={styles.value}>{mode === 'date' ? formatDate(value.toISOString()) : formatDateTime(value.toISOString())}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: spacing.sm },
  label: { ...typography.body, color: colors.text, flexShrink: 1 },
  button: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  value: { ...typography.body, color: colors.primary },
});
