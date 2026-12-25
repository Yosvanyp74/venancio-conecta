import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/api/auth';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';
import { emailCodeError, makeCodeSchema } from '@/utils/emailCode';

/** `gate`: se muestra en lugar de un formulario de publicar, que aparece solo al confirmar. */
function VerifyEmail({ gate = false }: { gate?: boolean }) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null);

  const verify = async () => {
    const parsed = makeCodeSchema(t).safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(undefined);
    setBusy('verify');
    try {
      await authApi.verifyEmail(parsed.data);
      const current = useAuthStore.getState().user;
      if (current) useAuthStore.getState().setUser({ ...current, emailVerified: true, emailVerification: 'none' });
      if (!gate) {
        Alert.alert(t('mobile.verifyEmail.doneTitle'), t('mobile.verifyEmail.done'));
        navigation.goBack();
      }
    } catch (e) {
      setError(emailCodeError(e, t, 'mobile.verifyEmail.failed'));
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setError(undefined);
    setBusy('resend');
    try {
      await authApi.resendVerification();
      Alert.alert(t('mobile.verifyEmail.title'), t('mobile.verifyEmail.sent'));
    } catch (e: any) {
      // 400: ya se confirmó en otro sitio.
      if (e?.response?.status === 400) void useAuthStore.getState().checkAuth();
      else setError(emailCodeError(e, t, 'mobile.forgot.failed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {navigation.canGoBack() && (
            <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel={t('common.actions.back')}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          )}
          <Text style={styles.title}>{t('mobile.verifyEmail.title')}</Text>
          {gate && <Text style={styles.text}>{t('mobile.verifyEmail.gate')}</Text>}
          <Text style={styles.text}>{t('mobile.verifyEmail.description', { email: user?.email ?? '' })}</Text>
          <Input
            label={t('mobile.emailCode.label')}
            placeholder={t('mobile.emailCode.placeholder')}
            leftIcon="keypad-outline"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChangeText={setCode}
            error={error}
          />
          <Button title={t('mobile.verifyEmail.submit')} onPress={() => { void verify(); }} loading={busy === 'verify'} disabled={busy !== null} />
          <TouchableOpacity style={styles.link} onPress={() => { void resend(); }} disabled={busy !== null} accessibilityRole="button">
            <Text style={styles.linkText}>{t('mobile.emailCode.resend')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function VerifyEmailScreen() {
  return <VerifyEmail />;
}

/** Pide confirmar el correo antes de un formulario de publicar. Editar algo ya publicado (con `id`) no lo pide. */
export function withVerifiedEmail<P extends object>(Component: React.ComponentType<P>): React.FC<P> {
  return function VerifiedOnly(props: P) {
    const required = useAuthStore((s) => s.user?.emailVerification === 'required');
    const editing = !!(props as { route?: { params?: { id?: string } } }).route?.params?.id;
    return required && !editing ? <VerifyEmail gate /> : <Component {...props} />;
  };
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg },
  back: { marginBottom: spacing.lg, alignSelf: 'flex-start' },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.sm },
  text: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md, lineHeight: 24 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  linkText: { ...typography.body, fontWeight: '600', color: colors.primary },
});
