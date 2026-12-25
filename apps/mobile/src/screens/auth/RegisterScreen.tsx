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
import { useTranslation } from 'react-i18next';
import { makePasswordSchema } from '@/utils/emailCode';
import type { AuthStackParamList } from '@/types';

type RegisterNav = StackNavigationProp<AuthStackParamList, 'Register'>;

const makeRegisterSchema = (t: (key: string) => string) =>
  z
    .object({
      firstName: z.string().min(2, t('mobile.validation.min2')),
      lastName: z.string().min(2, t('mobile.validation.min2')),
      email: z.string().email(t('mobile.validation.emailInvalid')),
      phone: z.string().optional(),
      password: makePasswordSchema(t),
      confirmPassword: z.string().min(8, t('mobile.validation.min8')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('mobile.validation.passwordMismatch'),
      path: ['confirmPassword'],
    });

type RegisterFormData = z.infer<ReturnType<typeof makeRegisterSchema>>;

export default function RegisterScreen() {
  const navigation = useNavigation<RegisterNav>();
  const { t } = useTranslation();
  const registerSchema = useMemo(() => makeRegisterSchema(t), [t]);
  const { register: registerUser, isLoading } = useAuthStore();
  const [secureText, setSecureText] = useState(true);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await registerUser({
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || undefined,
      });
    } catch (error: any) {
      Alert.alert(
        t('mobile.common.error'),
        error?.response?.data?.message || t('mobile.register.failed'),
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{t('mobile.register.title')}</Text>
          <Text style={styles.subtitle}>{t('mobile.register.subtitle')}</Text>

          {/* Form */}
          <View style={styles.formContainer}>
            <View style={styles.row}>
              <View style={styles.halfField}>
                <Controller
                  control={control}
                  name="firstName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t('mobile.register.firstName')}
                      placeholder={t('mobile.register.firstName')}
                      leftIcon="person-outline"
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      error={errors.firstName?.message}
                    />
                  )}
                />
              </View>
              <View style={styles.halfField}>
                <Controller
                  control={control}
                  name="lastName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t('mobile.register.lastName')}
                      placeholder={t('mobile.register.lastName')}
                      leftIcon="person-outline"
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      error={errors.lastName?.message}
                    />
                  )}
                />
              </View>
            </View>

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
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t('mobile.register.phone')}
                  placeholder="+55 11 99999-9999"
                  leftIcon="call-outline"
                  keyboardType="phone-pad"
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  error={errors.phone?.message}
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

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t('mobile.register.confirmPassword')}
                  placeholder="••••••••"
                  leftIcon="lock-closed-outline"
                  secureTextEntry={secureText}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  value={value}
                  error={errors.confirmPassword?.message}
                />
              )}
            />

            <Button
              title={t('mobile.register.title')}
              onPress={() => { void handleSubmit(onSubmit)(); }}
              loading={isLoading}
            />
          </View>

          {/* Bottom link */}
          <View style={styles.bottomContainer}>
            <Text style={styles.bottomText}>{t('mobile.register.haveAccount')}</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.bottomLink}>{t('mobile.register.login')}</Text>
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
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  header: { marginBottom: spacing.lg },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl },
  formContainer: { marginBottom: spacing.xl },
  row: { flexDirection: 'row', gap: spacing.sm },
  halfField: { flex: 1 },
  eyeIcon: { position: 'absolute', right: spacing.sm, top: 38 },
  bottomContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg, marginBottom: spacing.xl },
  bottomText: { ...typography.body, color: colors.textSecondary },
  bottomLink: { ...typography.body, color: colors.primary, fontWeight: '600' },
});
