import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '@/api/marketplace';
import { uploadMerchantImage, type MerchantImageFolder } from '@/api/merchant';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface Props {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: MerchantImageFolder;
  max?: number;
  size?: number;
  /** Con él, la foto ocupa todo el ancho y se ve recortada a esa proporción. */
  aspectRatio?: number;
}

/** Elige fotos de la galería, las sube al instante y guarda sus URLs. */
export default function ImagePickerField({ value, onChange, folder, max = 5, size = 84, aspectRatio }: Props) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const box = aspectRatio ? ({ width: '100%', aspectRatio } as const) : { width: size, height: size };

  const add = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('mobile.createListing.permissionTitle'), t('mobile.createListing.permissionMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: max > 1,
      selectionLimit: Math.max(max - value.length, 1),
      // Original en JPEG (no HEIC); prepareImage la reduce y comprime una sola vez.
      quality: 1,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const asset of result.assets) urls.push(await uploadMerchantImage(asset, folder));
      onChange([...value, ...urls].slice(0, max));
    } catch (e) {
      Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.row}>
      {value.map((url, i) => (
        <View key={url} style={box}>
          <Image source={{ uri: url }} style={[styles.img, box]} />
          <TouchableOpacity
            style={styles.remove}
            onPress={() => onChange(value.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={t('common.actions.delete')}
          >
            <Ionicons name="close" size={14} color={colors.white} />
          </TouchableOpacity>
        </View>
      ))}
      {value.length < max && (
        <TouchableOpacity style={[styles.add, box]} onPress={add} disabled={uploading} accessibilityRole="button">
          {uploading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Ionicons name="camera-outline" size={22} color={colors.primary} />
              <Text style={styles.addText}>{t('marketplace.merchant.products.addPhoto')}</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  img: { borderRadius: borderRadius.md, backgroundColor: colors.muted },
  remove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  add: { borderRadius: borderRadius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', gap: 2 },
  addText: { ...typography.caption, color: colors.primary },
});
