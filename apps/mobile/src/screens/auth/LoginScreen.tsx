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
import { useAuthStore } from '@/store/authStore';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import BrandLogo from '@/components/common/BrandLogo';
import { useTranslation } from 'react-i18next';
import type { AuthStackParamList } from '@/types';

type LoginNav = StackNavigationProp<AuthStackParamList, 'Login'>;

const makeLoginSchema = (t: (key: string) => string) =>
  z.object({
    email: z.string().email(t('mobile.validation.emailInvalid')),
    password: z.string().min(8, t('mobile.validation.min8')),
  });

type LoginFormData = z.infer<ReturnType<typeof makeLoginSchema>>;

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const { t } = useTranslation();
  const loginSchema = useMemo(() => makeLoginSchema(t), [t]);
  const { login, isLoading } = useAuthStore();
  const [secureText, setSecureText] = useState(true);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
    } catch (error: any) {
      Alert.alert(
        t('mobile.common.error'),
        error?.response?.data?.message || t('mobile.login.failed'),
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Branding */}
          <View style={styles.brandingContainer}>
            <BrandLogo size={96} showName={false} />
            <Text style={styles.title}>{t('mobile.login.title')}</Text>
            <Text style={styles.subtitle}>{t('mobile.login.subtitle')}</Text>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <Controller
              control={control}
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
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <View>
                  <Input
                    label={t('mobile.common.password')}
                    placeholder="••••••••"
                    leftIcon="lock-closed-outline"
                    secureTextEntry={secureText}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    value={value}
                    error={errors.password?.message}
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setSecureText(!secureText)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={secureText ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              )}
            />

            <Button
              title={t('mobile.login.submit')}
              onPress={() => { void handleSubmit(onSubmit)(); }}
              loading={isLoading}
            />

            <TouchableOpacity
              style={styles.forgotLink}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={styles.forgotText}>{t('mobile.login.forgot')}</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom link */}
          <View style={styles.bottomContainer}>
            <Text style={styles.bottomText}>{t('mobile.login.noAccount')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.bottomLink}>{t('mobile.login.register')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  brandingContainer: { alignItems: 'center', marginBottom: spacing.xxl },
  title: { ...typography.h1, color: colors.primary, marginTop: spacing.sm },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  formContainer: { marginBottom: spacing.xl },
  eyeIcon: { position: 'absolute', right: spacing.sm, top: 38 },
  forgotLink: { alignItems: 'center', marginTop: spacing.md },
  forgotText: { ...typography.bodySmall, color: colors.primary },
  bottomContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  bottomText: { ...typography.body, color: colors.textSecondary },
  bottomLink: { ...typography.body, color: colors.primary, fontWeight: '600' },
});
