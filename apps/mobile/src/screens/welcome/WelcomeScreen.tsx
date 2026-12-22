import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import BrandLogo from '@/components/common/BrandLogo';
import Button from '@/components/common/Button';
import LanguageToggle from '@/components/common/LanguageToggle';
import { colors, spacing, typography } from '@/theme';
import { brand } from '../../../../../packages/brand/tokens';

const SLIDES: { key: string; icon: keyof typeof Ionicons.glyphMap | null }[] = [
  { key: 'city', icon: null },
  { key: 'jobs', icon: 'notifications-outline' },
  { key: 'daily', icon: 'medkit-outline' },
];

/** Bienvenida de la primera vez: qué hay en la app y dos caminos, crear cuenta o mirar sin ella. */
export default function WelcomeScreen({ onDone }: { onDone: (wantsAccount: boolean) => void }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList>(null);
  const [page, setPage] = useState(0);
  const isLast = page === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <LanguageToggle />
      </View>
      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(slide) => slide.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            {item.icon ? (
              <View style={styles.icon}>
                <Ionicons name={item.icon} size={72} color={colors.primary} />
              </View>
            ) : (
              <BrandLogo size={140} showName={false} />
            )}
            <Text style={styles.title}>{t(`mobile.welcome.${item.key}.title`, { city: brand.defaultCity })}</Text>
            <Text style={styles.message}>{t(`mobile.welcome.${item.key}.message`)}</Text>
          </View>
        )}
      />
      <View style={styles.dots}>
        {SLIDES.map((slide, i) => <View key={slide.key} style={[styles.dot, i === page && styles.dotActive]} />)}
      </View>
      <View style={styles.actions}>
        {isLast ? (
          <Button title={t('mobile.guest.register')} onPress={() => onDone(true)} />
        ) : (
          <Button
            title={t('mobile.welcome.next')}
            onPress={() => {
              list.current?.scrollToIndex({ index: page + 1 });
              // En Android, moverse por código no siempre avisa de que terminó.
              setPage(page + 1);
            }}
          />
        )}
        <TouchableOpacity style={styles.skip} onPress={() => onDone(false)} accessibilityRole="button">
          <Text style={styles.skipText}>{t(isLast ? 'mobile.welcome.explore' : 'mobile.welcome.skip')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  top: { paddingTop: spacing.md },
  slide: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  icon: { width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  title: { ...typography.h2, color: colors.text, textAlign: 'center' },
  message: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.primary },
  actions: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  skip: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  skipText: { ...typography.body, fontWeight: '600', color: colors.primary },
});
