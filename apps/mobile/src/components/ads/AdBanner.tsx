import React, { useState } from 'react';
import { Alert, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adsApi } from '@/api/ads';
import { borderRadius, colors, spacing, typography } from '@/theme';
import type { BannerPlacement } from '@/types';

/** Publicidad de un comercio. No ocupa sitio si no hay ninguna, si está apagada o si la imagen no carga. */
export default function AdBanner({ placement, style }: { placement: BannerPlacement; style?: object }) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const [failedId, setFailedId] = useState<string | null>(null);
  const { data: banner } = useQuery({ queryKey: ['ads', placement], queryFn: () => adsApi.banner(placement) });
  if (!banner || failedId === banner.id) return null;

  const open = () => {
    adsApi.track(banner.id, 'click');
    if (banner.link) {
      Linking.openURL(banner.link).catch(() => Alert.alert(t('mobile.common.error'), t('mobile.businessDetail.linkFailed')));
    } else if (banner.businessId) {
      navigation.navigate('BusinessDetail', { id: banner.businessId });
    }
  };

  return (
    <TouchableOpacity
      style={[styles.box, style]}
      onPress={open}
      disabled={!banner.link && !banner.businessId}
      activeOpacity={0.85}
      accessibilityRole={banner.link ? 'link' : 'button'}
      accessibilityLabel={`${t('marketplace.ads.label')}: ${banner.title}`}
    >
      <Image
        source={{ uri: banner.image }}
        style={styles.image}
        resizeMode="cover"
        onLoad={() => adsApi.track(banner.id, 'view')}
        onError={() => setFailedId(banner.id)}
      />
      <View style={styles.label}>
        <Text style={styles.labelText}>{t('marketplace.ads.label')}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: borderRadius.lg, overflow: 'hidden', backgroundColor: colors.muted },
  image: { width: '100%', aspectRatio: 3 },
  label: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    backgroundColor: colors.overlay,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  labelText: { ...typography.tiny, color: colors.white },
});
