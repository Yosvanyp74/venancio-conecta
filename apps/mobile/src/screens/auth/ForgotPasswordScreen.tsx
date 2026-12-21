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
import type { AuthStackParamList } from '@/types';

type ForgotNav = StackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

const makeSchema = (t: (key: string) => string) =>
  z.object({
    email: z.string().email(t('mobile.validation.emailInvalid')),
  });

type ForgotFormData = z.infer<ReturnType<typeof makeSchema>>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<ForgotNav>();
  const { t } = useTranslation();
  const schema = useMemo(() => makeSchema(t), [t]);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotFormData) => {
    setLoading(true);
    try {
      await authApi.forgotPassword(data.email);
      Alert.alert(
        t('mobile.forgot.sentTitle'),
        t('mobile.forgot.sentMessage'),
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error: any) {
      Alert.alert(
        t('mobile.common.error'),
        error?.response?.data?.message || t('mobile.forgot.failed'),
      );
    } finally {
      setLoading(false);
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
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.title}>{t('mobile.forgot.title')}</Text>
          <Text style={styles.description}>
            {t('mobile.forgot.description')}
          </Text>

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

            <Button
              title={t('mobile.forgot.submit')}
              onPress={() => { void handleSubmit(onSubmit)(); }}
              loading={loading}
            />
          </View>

          {/* Back to login */}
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
  loginLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  loginLinkText: { ...typography.body, color: colors.primary },
});
