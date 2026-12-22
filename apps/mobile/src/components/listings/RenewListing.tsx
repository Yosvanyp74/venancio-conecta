import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { listingsApi } from '@/api/listings';
import { apiErrorMessage } from '@/api/marketplace';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { listingExpiry, type Listing } from '@/types';
import { formatDate } from '@/utils/format';

/** En un anuncio propio que caduca pronto o ya caducó: cuánto queda y «Renovar» de un toque. */
export default function RenewListing({ listing }: { listing: Listing }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const renew = useMutation({
    mutationFn: () => listingsApi.renew(listing.id),
    onSuccess: ({ expiresAt }) => {
      for (const queryKey of [['myListings'], ['listing', listing.id], ['listings']]) queryClient.invalidateQueries({ queryKey });
      Alert.alert(t('mobile.expiry.renewedTitle'), t('mobile.expiry.renewed', { date: formatDate(expiresAt!) }));
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.expiry.failed')),
  });

  const { state, days } = listingExpiry(listing);
  if (state === 'ok') return null;
  return (
    <View style={[styles.box, state === 'expired' && styles.expired]}>
      <Text style={styles.text}>{state === 'expired' ? t('mobile.expiry.expired') : t('mobile.expiry.left', { count: days })}</Text>
      <TouchableOpacity style={styles.button} onPress={() => renew.mutate()} disabled={renew.isPending} accessibilityRole="button">
        <Ionicons name="refresh" size={16} color={colors.white} />
        <Text style={styles.buttonText}>{t(renew.isPending ? 'mobile.expiry.renewing' : 'mobile.expiry.renew')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, marginTop: spacing.xs, padding: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.warningLight },
  expired: { backgroundColor: colors.errorLight },
  text: { ...typography.caption, color: colors.text },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 40, borderRadius: borderRadius.md, backgroundColor: colors.primary },
  buttonText: { ...typography.bodySmall, fontWeight: '600', color: colors.white },
});
