import React from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listingsApi } from '@/api/listings';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { colors, spacing } from '@/theme';
import type { HomeStackParamList } from '@/types';
import { ListingForm } from './CreateListingScreen';

/** Editar un anuncio propio: se piden siempre los datos actuales antes de mostrar el formulario. */
export default function EditListingScreen() {
  const { t } = useTranslation();
  const { id } = useRoute<RouteProp<HomeStackParamList, 'EditListing'>>().params;
  const { data: listing, isPending, refetch } = useQuery({
    queryKey: ['listing', id, 'edit'],
    queryFn: () => listingsApi.getById(id),
    gcTime: 0,
  });

  if (listing) return <ListingForm listing={listing} />;
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('common.editListing.title')} />
      {isPending ? <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} /> : <ErrorState onRetry={refetch} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
