import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { Listing } from '@/types';

/** En un anuncio propio. La pila de navegación donde se use debe tener la pantalla `EditListing`. */
export default function EditListingButton({ listing }: { listing: Listing }) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  if (listing.status === 'SOLD') return null;
  return (
    <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('EditListing', { id: listing.id })} accessibilityRole="button">
      <Ionicons name="create-outline" size={16} color={colors.primary} />
      <Text style={styles.text}>{t('common.actions.edit')}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 40,
    marginTop: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  text: { ...typography.bodySmall, fontWeight: '600', color: colors.primary },
});
