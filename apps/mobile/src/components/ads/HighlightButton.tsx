import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adsApi } from '@/api/ads';
import { apiErrorMessage } from '@/api/marketplace';
import Button from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { formatDate, formatPrice } from '@/utils/format';

interface Props {
  kind: 'listing' | 'job';
  item: { id: string; title: string; featuredUntil?: string | null };
  /** Publicado y sin caducar: lo demás no se puede destacar. */
  published: boolean;
}

/**
 * En un anuncio o empleo propio: hasta cuándo está destacado y, si se vende en la app (`mobileAds`), destacarlo o alargarlo.
 * La pila de navegación donde se use debe tener la pantalla `Payment`.
 */
export default function HighlightButton({ kind, item, published }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((s) => s.user?.id);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const { data: options } = useQuery({ queryKey: ['highlight-options', userId], queryFn: adsApi.highlightOptions, enabled: !!userId });
  const prices = options?.enabled && options.mobile ? options.prices[kind].filter((p) => p.price > 0) : [];
  const days = chosen ?? prices[0]?.days;

  const buy = useMutation({
    mutationFn: () => adsApi.buyHighlight(kind, item.id, days!),
    onSuccess: ({ id }) => {
      setOpen(false);
      navigation.navigate('Payment', { id });
    },
    onError: (e) => Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('marketplace.merchant.errors.action')),
  });

  const offered = published && prices.length > 0;
  if (!item.featuredUntil && !offered) return null;
  return (
    <View style={styles.box}>
      {item.featuredUntil && <Text style={styles.until}>{t('marketplace.ads.until', { date: formatDate(item.featuredUntil) })}</Text>}
      {offered && (
        <TouchableOpacity style={styles.button} onPress={() => setOpen(true)} accessibilityRole="button">
          <Ionicons name="star-outline" size={16} color={colors.primary} />
          <Text style={styles.buttonText}>{t(`marketplace.ads.${item.featuredUntil ? 'extendAction' : 'highlightAction'}`)}</Text>
        </TouchableOpacity>
      )}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel={t('common.actions.close')} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <Text style={styles.title}>{t(`marketplace.ads.${kind === 'job' ? 'highlightJobTitle' : 'highlightTitle'}`)}</Text>
          <Text style={styles.name} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.text}>{t(`marketplace.ads.${kind === 'job' ? 'jobsText' : 'highlightText'}`)}</Text>
          {prices.map((p) => {
            const selected = p.days === days;
            const online = !!options?.enabled && options.onlinePayment;
            return (
              <TouchableOpacity
                key={p.days}
                style={[styles.option, online && selected && styles.selected]}
                onPress={() => setChosen(p.days)}
                disabled={!online}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                {online && <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? colors.primary : colors.textMuted} />}
                <Text style={styles.days}>{t('marketplace.ads.days', { count: p.days })}</Text>
                <Text style={styles.price}>{formatPrice(p.price)}</Text>
              </TouchableOpacity>
            );
          })}
          {options?.enabled && options.onlinePayment ? (
            <>
              <Button title={t('marketplace.payments.continue')} onPress={() => buy.mutate()} loading={buy.isPending} />
              <Text style={styles.text}>{t('marketplace.payments.methods')}</Text>
            </>
          ) : (
            <Text style={styles.text} selectable>
              {options?.enabled && options.contactEmail ? `${t('marketplace.ads.contact')} ${options.contactEmail}` : t('marketplace.ads.noContact')}
            </Text>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, marginTop: spacing.xs },
  until: { ...typography.caption, color: colors.primaryDark },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  buttonText: { ...typography.bodySmall, fontWeight: '600', color: colors.primary },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.white, padding: spacing.md, gap: spacing.sm },
  title: { ...typography.h3, color: colors.text },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  text: { ...typography.bodySmall, color: colors.textSecondary },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  days: { ...typography.body, color: colors.text, flex: 1 },
  price: { ...typography.body, fontWeight: '700', color: colors.text },
});
