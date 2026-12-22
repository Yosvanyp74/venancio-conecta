import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, spacing, typography } from '@/theme';

const LANGUAGES = [
  { code: 'pt', labelKey: 'common.mobileSettings.language.portuguese' },
  { code: 'es', labelKey: 'common.mobileSettings.language.spanish' },
];

export default function LanguageToggle() {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.row}>
      {LANGUAGES.map(({ code, labelKey }) => {
        const active = i18n.language.startsWith(code);
        return (
          <TouchableOpacity
            key={code}
            style={[styles.option, active && styles.active]}
            onPress={() => { void i18n.changeLanguage(code); }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            <Text style={[styles.text, active && styles.textActive]}>{t(labelKey)}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'center', gap: spacing.sm },
  option: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  active: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  text: { ...typography.bodySmall, color: colors.textSecondary },
  textActive: { color: colors.primaryDark, fontWeight: '600' },
});
