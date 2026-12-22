import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import Button from '@/components/common/Button';
import LanguageToggle from '@/components/common/LanguageToggle';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';

type Area = 'create' | 'messages' | 'profile';

const ICONS: Record<Area, keyof typeof Ionicons.glyphMap> = {
  create: 'add-circle-outline',
  messages: 'chatbubbles-outline',
  profile: 'person-circle-outline',
};

/** Lo que ve un visitante en una pestaña que necesita cuenta. */
function GuestGate({ area }: { area: Area }) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.content}>
        <Ionicons name={ICONS[area]} size={72} color={colors.primary} />
        <Text style={styles.title}>{t(`mobile.guest.${area}.title`)}</Text>
        <Text style={styles.message}>{t(`mobile.guest.${area}.message`)}</Text>
        <View style={styles.actions}>
          <Button title={t('mobile.guest.register')} onPress={() => navigation.navigate('Auth', { screen: 'Register', initial: false })} />
          <TouchableOpacity style={styles.login} onPress={() => navigation.navigate('Auth')} accessibilityRole="button">
            <Text style={styles.loginText}>{t('mobile.guest.login')}</Text>
          </TouchableOpacity>
        </View>
      </View>
      {area === 'profile' && (
        <View style={styles.language}>
          <LanguageToggle />
        </View>
      )}
    </SafeAreaView>
  );
}

/** Envuelve una pestaña: sin sesión muestra la puerta en vez de su contenido. */
export function withAccount(Component: React.ComponentType, area: Area): React.FC {
  return function AccountOnly() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return isAuthenticated ? <Component /> : <GuestGate area={area} />;
  };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.sm },
  title: { ...typography.h2, color: colors.text, textAlign: 'center' },
  message: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  actions: { alignSelf: 'stretch', marginTop: spacing.lg, gap: spacing.sm },
  login: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  loginText: { ...typography.body, fontWeight: '600', color: colors.primary },
  language: { paddingBottom: spacing.lg },
});
