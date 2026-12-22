import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { MerchantStackParamList } from '@/types/merchant';

interface Props {
  title: string;
  /** Por qué hace falta un negocio, para quien no tiene ninguno. */
  needBusiness: string;
  screen: keyof MerchantStackParamList;
}

/** Acceso desde una lista pública (empleos, eventos) al formulario de «Mi negocio». */
export default function PublishBanner({ title, needBusiness, screen }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const { business, isSuccess } = useCurrentBusiness();
  if (!isSuccess) return null;

  const onPress = () => {
    if (business) {
      navigation.navigate('BusinessTab', { screen, initial: false });
      return;
    }
    // Se publica en nombre de un negocio: quien no tiene ninguno va antes a registrarlo.
    Alert.alert(t('mobile.publish.needBusinessTitle'), needBusiness, [
      { text: t('mobile.common.cancel'), style: 'cancel' },
      {
        text: t('mobile.profile.createBusiness'),
        onPress: () => navigation.navigate('ProfileTab', { screen: 'CreateBusiness', initial: false }),
      },
    ]);
  };

  return (
    <TouchableOpacity style={styles.banner} onPress={onPress} accessibilityRole="button">
      <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.hint}>{t('mobile.publish.hint')}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primarySoft,
  },
  title: { ...typography.body, fontWeight: '600', color: colors.primary },
  hint: { ...typography.caption, color: colors.textSecondary },
});
