import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { settingsApi } from '@/api/settings';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { ProfileStackParamList } from '@/types';
import { brand } from '../../../../../packages/brand/tokens';

/** Términos o privacidad: los textos viven en `packages/i18n` (legal.json), compartidos con la web. */
export default function LegalScreen() {
  const { t } = useTranslation();
  const { doc } = useRoute<RouteProp<ProfileStackParamList, 'Legal'>>().params;
  // Los textos van en la app: sin red solo faltaría el correo de contacto.
  const { data: settings } = useQuery({ queryKey: ['settings', 'public'], queryFn: settingsApi.getPublic });
  const sections = t(`legal.docs.${doc}.sections`, {
    returnObjects: true,
    name: settings?.platformName || brand.name,
    city: settings?.cityName || brand.defaultCity,
  }) as { title: string; body: string }[];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t(`legal.docs.${doc}.title`)} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.draft}>{t('legal.draft')}</Text>
        {sections.map((s) => (
          <View key={s.title}>
            <Text style={styles.title} accessibilityRole="header">{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
        <View>
          <Text style={styles.title} accessibilityRole="header">{t('legal.contact')}</Text>
          <Text style={styles.body} selectable>{settings?.contactEmail || t('legal.contactEmpty')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.lg },
  draft: {
    ...typography.bodySmall,
    color: colors.text,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  title: { ...typography.h3, fontSize: 17, color: colors.text, marginBottom: spacing.xs },
  body: { ...typography.body, color: colors.textSecondary },
});
