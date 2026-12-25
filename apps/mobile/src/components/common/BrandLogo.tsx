import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '@/theme';
import { brand } from '../../../../../packages/brand/tokens';

interface BrandLogoProps {
  size?: number;
  showName?: boolean;
  city?: string;
}

// Marca: pin con dos hojas (verde erva y ámbar cuia). La ciudad cambia al expandir a otras.
export default function BrandLogo({ size = 80, showName = true, city }: BrandLogoProps) {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../../assets/splash-icon.png')}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      {showName && (
        <>
          <Text style={styles.name}>{brand.name}</Text>
          {city ? <Text style={styles.city}>{city}</Text> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  name: { ...typography.h2, color: colors.primaryDark, marginTop: 4 },
  city: { ...typography.bodySmall, color: colors.textSecondary },
});
