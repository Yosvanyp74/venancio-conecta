import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { listingsApi } from '@/api/listings';
import { apiErrorMessage } from '@/api/marketplace';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { canMarkSold, soldKind, type Listing } from '@/types';

interface Props {
  listing: Listing;
  /** Tras borrarlo, por ejemplo para salir de su ficha. */
  onDeleted?: () => void;
}

/** En un anuncio propio: editar, marcar como vendido (o reponerlo) y borrar. La pila donde se use debe tener `EditListing`. */
export default function OwnListingActions({ listing, onDeleted }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const sold = listing.status === 'SOLD';

  const refresh = () => {
    for (const queryKey of [['myListings'], ['listings'], ['favorites']]) queryClient.invalidateQueries({ queryKey });
  };
  const onError = (e: unknown) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('common.ownListing.failed'));

  const setStatus = useMutation({
    mutationFn: (status: 'ACTIVE' | 'SOLD') => listingsApi.update(listing.id, { status }),
    onSuccess: (_data, status) => {
      refresh();
      queryClient.invalidateQueries({ queryKey: ['listing', listing.id] });
      if (status === 'ACTIVE') Alert.alert(t('common.ownListing.relist'), t('common.ownListing.relisted'));
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => listingsApi.delete(listing.id),
    onSuccess: () => {
      onDeleted?.();
      refresh();
    },
    onError,
  });
  const busy = setStatus.isPending || remove.isPending;
  const markLabel = t(soldKind(listing) === 'rented' ? 'common.ownListing.markRented' : 'common.ownListing.markSold');

  const confirmSold = () =>
    Alert.alert(t('common.ownListing.markTitle'), t('common.ownListing.markText'), [
      { text: t('common.actions.cancel'), style: 'cancel' },
      { text: markLabel, onPress: () => setStatus.mutate('SOLD') },
    ]);
  const confirmDelete = () =>
    Alert.alert(
      t('common.ownListing.deleteTitle'),
      [t('common.ownListing.deleteText'), listing.featuredUntil && t('common.ownListing.deleteFeatured')].filter(Boolean).join(' '),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        { text: t('common.actions.delete'), style: 'destructive', onPress: () => remove.mutate() },
      ],
    );

  return (
    <View style={[styles.box, busy && styles.busy]}>
      {listing.status === 'PENDING_APPROVAL' && <Text style={styles.note}>{t('common.ownListing.pending')}</Text>}
      {listing.status === 'REJECTED' && (
        <Text style={[styles.note, styles.rejected]}>
          {t('common.ownListing.rejected')}
          {listing.rejectionReason ? `\n${t('common.ownListing.rejectedReason', { reason: listing.rejectionReason })}` : ''}
        </Text>
      )}
      <View style={styles.row}>
        {sold ? (
          <TouchableOpacity style={[styles.button, styles.grow]} onPress={() => setStatus.mutate('ACTIVE')} disabled={busy} accessibilityRole="button">
            <Text style={styles.text}>{t('common.ownListing.relist')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.grow]}
            onPress={() => navigation.navigate('EditListing', { id: listing.id })}
            disabled={busy}
            accessibilityRole="button"
          >
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={styles.text}>{t('common.actions.edit')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.button, styles.delete]}
          onPress={confirmDelete}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={t('common.actions.delete')}
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
        </TouchableOpacity>
      </View>
      {canMarkSold(listing) && (
        <TouchableOpacity style={styles.button} onPress={confirmSold} disabled={busy} accessibilityRole="button">
          <Text style={styles.text}>{markLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, marginTop: spacing.xs },
  busy: { opacity: 0.5 },
  row: { flexDirection: 'row', gap: spacing.xs },
  grow: { flex: 1 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  note: { ...typography.bodySmall, color: colors.textSecondary },
  rejected: { color: colors.error },
  delete: { width: 44, borderColor: colors.error },
  text: { ...typography.bodySmall, fontWeight: '600', color: colors.primary, textAlign: 'center' },
});
