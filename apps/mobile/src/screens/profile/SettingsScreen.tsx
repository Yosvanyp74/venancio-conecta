import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';

import { usersApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import type { ProfileStackParamList } from '@/types';

function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<StackNavigationProp<ProfileStackParamList, 'Settings'>>();
  const { user, setUser, logout } = useAuthStore();

  const notificationsEnabled = user?.notificationsEnabled ?? true;
  const emailNotifications = user?.emailNotifications ?? true;
  const pushNotifications = user?.pushNotifications ?? true;

  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      usersApi.changePassword(data),
    onSuccess: () => {
      Alert.alert(t('common.mobileSettings.alerts.successTitle'), t('common.mobileSettings.alerts.passwordChanged'));
    },
    onError: () => {
      Alert.alert(t('common.mobileSettings.alerts.errorTitle'), t('common.mobileSettings.alerts.passwordChangeFailed'));
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => usersApi.deleteAccount(),
    onSuccess: () => {
      logout();
    },
    onError: (error: any) => {
      // 409: hay pedidos sin terminar, suyos o de su negocio.
      const reason = error?.response?.status === 409 ? 'deleteAccountOpenOrders' : 'deleteAccountFailed';
      Alert.alert(t('common.mobileSettings.alerts.errorTitle'), t(`common.mobileSettings.alerts.${reason}`));
    },
  });

  const handleChangePassword = () => {
    let currentPassword = '';
    let newPassword = '';

    Alert.prompt(
      t('common.mobileSettings.password.title'),
      t('common.mobileSettings.password.currentPrompt'),
      [
        { text: t('common.mobileSettings.password.cancel'), style: 'cancel' },
        {
          text: t('common.mobileSettings.password.next'),
          onPress: (value: string | undefined) => {
            currentPassword = value ?? '';
            Alert.prompt(
              t('common.mobileSettings.password.title'),
              t('common.mobileSettings.password.newPrompt'),
              [
                { text: t('common.mobileSettings.password.cancel'), style: 'cancel' },
                {
                  text: t('common.mobileSettings.password.change'),
                  onPress: (newVal: string | undefined) => {
                    newPassword = newVal ?? '';
                    if (currentPassword && newPassword) {
                      changePasswordMutation.mutate({ currentPassword, newPassword });
                    }
                  },
                },
              ],
              'secure-text',
            );
          },
        },
      ],
      'secure-text',
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('common.mobileSettings.alerts.deleteAccountTitle'),
      t('common.mobileSettings.alerts.deleteAccountConfirm'),
      [
        { text: t('common.mobileSettings.password.cancel'), style: 'cancel' },
        {
          text: t('common.mobileSettings.actions.deleteAccount'),
          style: 'destructive',
          onPress: () => deleteAccountMutation.mutate(),
        },
      ],
    );
  };

  const handleToggleNotifications = async (
    field: 'notificationsEnabled' | 'emailNotifications' | 'pushNotifications',
    value: boolean,
  ) => {
    // Se mueve al tocar y, si no se pudo guardar, vuelve atrás.
    const apply = (v: boolean) => {
      const current = useAuthStore.getState().user;
      if (current) setUser({ ...current, [field]: v });
    };
    apply(value);
    try {
      await usersApi.updateProfile({ [field]: value });
    } catch {
      apply(!value);
      Alert.alert(t('common.mobileSettings.alerts.errorTitle'), t('mobile.editProfile.updateFailed'));
    }
  };

  const renderSectionHeader = (title: string) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  const languageLabel = i18n.language.startsWith('pt')
    ? t('common.mobileSettings.language.portuguese')
    : t('common.mobileSettings.language.spanish');

  const handleSelectLanguage = () => {
    Alert.alert(
      t('common.mobileSettings.language.selectTitle'),
      undefined,
      [
        {
          text: t('common.mobileSettings.language.spanish'),
          onPress: () => i18n.changeLanguage('es'),
        },
        {
          text: t('common.mobileSettings.language.portuguese'),
          onPress: () => i18n.changeLanguage('pt'),
        },
        {
          text: t('common.mobileSettings.password.cancel'),
          style: 'cancel',
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('common.mobileSettings.title')}</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cuenta */}
        {renderSectionHeader(t('common.mobileSettings.sections.account'))}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.row}
            onPress={handleChangePassword}
            disabled={changePasswordMutation.isPending}
          >
            <Ionicons name="lock-closed-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.actions.changePassword')}</Text>
            {changePasswordMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            )}
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={handleSelectLanguage}>
            <Ionicons name="language-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.actions.language')}</Text>
            <Text style={styles.rowValue}>{languageLabel}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Notificaciones */}
        {renderSectionHeader(t('common.mobileSettings.sections.notifications'))}
        <View style={styles.section}>
          <View style={styles.row}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.notifications.all')}</Text>
            <Switch
              value={notificationsEnabled}
              onValueChange={(val) =>
                handleToggleNotifications('notificationsEnabled', val)
              }
              trackColor={{ false: colors.borderLight, true: `${colors.primary}80` }}
              thumbColor={notificationsEnabled ? colors.primary : colors.textMuted}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Ionicons name="mail-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.notifications.email')}</Text>
            <Switch
              value={emailNotifications}
              onValueChange={(val) =>
                handleToggleNotifications('emailNotifications', val)
              }
              trackColor={{ false: colors.borderLight, true: `${colors.primary}80` }}
              thumbColor={emailNotifications ? colors.primary : colors.textMuted}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Ionicons name="phone-portrait-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.notifications.push')}</Text>
            <Switch
              value={pushNotifications}
              onValueChange={(val) =>
                handleToggleNotifications('pushNotifications', val)
              }
              trackColor={{ false: colors.borderLight, true: `${colors.primary}80` }}
              thumbColor={pushNotifications ? colors.primary : colors.textMuted}
            />
          </View>
        </View>

        {/* Zona peligrosa */}
        {renderSectionHeader(t('common.mobileSettings.sections.danger'))}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.row}
            onPress={handleDeleteAccount}
            disabled={deleteAccountMutation.isPending}
          >
            <Ionicons name="trash-outline" size={20} color={colors.error} />
            <Text style={[styles.rowLabel, styles.dangerText]}>{t('common.mobileSettings.actions.deleteAccount')}</Text>
            {deleteAccountMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.error} />
            ) : (
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            )}
          </TouchableOpacity>
        </View>

        {/* Acerca de */}
        {renderSectionHeader(t('common.mobileSettings.sections.about'))}
        <View style={styles.section}>
          <View style={styles.row}>
            <Ionicons name="information-circle-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.actions.version')}</Text>
            <Text style={styles.rowValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Legal', { doc: 'terms' })}>
            <Ionicons name="document-text-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.actions.terms')}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.text} />
            <Text style={styles.rowLabel}>{t('common.mobileSettings.actions.privacy')}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  backButton: {
    padding: spacing.xs,
    width: 40,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  sectionHeader: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  section: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  rowLabel: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    marginLeft: spacing.md,
  },
  rowValue: {
    ...typography.body,
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: spacing.xl + spacing.md,
  },
  dangerText: {
    color: colors.error,
  },
  bottomSpacer: {
    height: spacing.xl * 2,
  },
});

export default SettingsScreen;
