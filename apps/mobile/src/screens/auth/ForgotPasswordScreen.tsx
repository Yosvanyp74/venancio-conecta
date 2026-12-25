import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '@/theme';
import { authApi } from '@/api/auth';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { useTranslation } from 'react-i18next';
import { emailCodeError, makeCodeSchema, makePasswordSchema } from '@/utils/emailCode';
import type { AuthStackParamList } from '@/types';

type ForgotNav = StackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

const makeEmailSchema = (t: (key: string) => string) =>
  z.object({ email: z.string().trim().email(t('mobile.validation.emailInvalid')) });

const makeResetSchema = (t: (key: string) => string) =>
  z
    .object({ code: makeCodeSchema(t), password: makePasswordSchema(t), confirmPassword: z.string() })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('mobile.validation.passwordMismatch'),
      path: ['confirmPassword'],
    });

type EmailData = z.infer<ReturnType<typeof makeEmailSchema>>;
type ResetData = z.infer<ReturnType<typeof makeResetSchema>>;

/** Dos pasos: el correo y, después, el código que llega con la contraseña nueva. */
export default function ForgotPasswordScreen() {
  const navigation = useNavigation<ForgotNav>();
  const { t } = useTranslation();
  const emailSchema = useMemo(() => makeEmailSchema(t), [t]);
  const resetSchema = useMemo(() => makeResetSchema(t), [t]);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const emailForm = useForm<EmailData>({ resolver: zodResolver(emailSchema), defaultValues: { email: '' } });
  const resetForm = useForm<ResetData>({
    resolver: zodResolver(resetSchema),
    defaultValues: { code: '', password: '', confirmPassword: '' },
  });

  const run = async (action: () => Promise<void>, fallback: string) => {
    setLoading(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(t('mobile.common.error'), emailCodeError(error, t, fallback));
    } finally {
      setLoading(false);
    }
  };

  const send = ({ email }: EmailData) =>
    run(async () => {
      await authApi.forgotPassword(email);
      setSentTo(email);
    }, 'mobile.forgot.failed');

  const resend = () =>
    run(async () => {
      await authApi.forgotPassword(sentTo!);
      Alert.alert(t('mobile.forgot.title'), t('mobile.emailCode.resent'));
    }, 'mobile.forgot.failed');

  const reset = ({ code, password }: ResetData) =>
    run(async () => {
      await authApi.resetPassword(sentTo!, code, password);
      Alert.alert(t('mobile.forgot.doneTitle'), t('mobile.forgot.done'), [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }, 'mobile.forgot.changeFailed');

  const backToEmail = () => {
    resetForm.reset();
    setSentTo(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity style={styles.backButton} onPress={sentTo ? backToEmail : () => navigation.goBack()} accessibilityRole="button" accessibilityLabel={t('common.actions.back')}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.title}>{t(sentTo ? 'mobile.forgot.codeTitle' : 'mobile.forgot.title')}</Text>
          <Text style={styles.description}>
            {sentTo ? t('mobile.forgot.codeDescription', { email: sentTo }) : t('mobile.forgot.description')}
          </Text>

          {sentTo ? (
            <View key="reset" style={styles.formContainer}>
              <Controller
                control={resetForm.control}
                name="code"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t('mobile.emailCode.label')}
                    placeholder={t('mobile.emailCode.placeholder')}
                    leftIcon="keypad-outline"
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    maxLength={6}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    value={value}
                    error={resetForm.formState.errors.code?.message}
                  />
                )}
              />
              {(['password', 'confirmPassword'] as const).map((name) => (
                <Controller
                  key={name}
                  control={resetForm.control}
                  name={name}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t(name === 'password' ? 'mobile.forgot.newPassword' : 'mobile.register.confirmPassword')}
                      placeholder="••••••••"
                      leftIcon="lock-closed-outline"
                      secureTextEntry
                      autoCapitalize="none"
                      textContentType="newPassword"
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      error={resetForm.formState.errors[name]?.message}
                    />
                  )}
                />
              ))}
              <Button title={t('mobile.forgot.change')} onPress={() => { void resetForm.handleSubmit(reset)(); }} loading={loading} />
              <TouchableOpacity style={styles.action} onPress={() => { void resend(); }} disabled={loading} accessibilityRole="button">
                <Text style={styles.loginLinkText}>{t('mobile.emailCode.resend')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.action} onPress={backToEmail} disabled={loading} accessibilityRole="button">
                <Text style={styles.loginLinkText}>{t('mobile.forgot.changeEmail')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View key="email" style={styles.formContainer}>
              <Controller
                control={emailForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t('mobile.common.email')}
                    placeholder={t('mobile.common.emailPlaceholder')}
                    leftIcon="mail-outline"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    value={value}
                    error={emailForm.formState.errors.email?.message}
                  />
                )}
              />
              <Button title={t('mobile.forgot.submit')} onPress={() => { void emailForm.handleSubmit(send)(); }} loading={loading} />
            </View>
          )}

          <TouchableOpacity style={styles.loginLink} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={16} color={colors.primary} />
            <Text style={styles.loginLinkText}>{t('mobile.forgot.back')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  backButton: { marginBottom: spacing.lg },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.sm },
  description: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl, lineHeight: 24 },
  formContainer: { marginBottom: spacing.xl },
  action: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  loginLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  loginLinkText: { ...typography.body, color: colors.primary },
});
