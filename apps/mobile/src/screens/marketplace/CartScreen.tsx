import React, { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage, productsApi, ordersApi } from '@/api/marketplace';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuthStore } from '@/store/authStore';
import { cartSubtotal, useCartStore } from '@/store/cartStore';
import Button from '@/components/common/Button';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { borderRadius, colors, shadows, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import type { HomeStackParamList, OrderPaymentMethod, OrderType } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'Cart'>;
const PAYMENT_METHODS: OrderPaymentMethod[] = ['PIX', 'CASH', 'DEBIT_CARD', 'CREDIT_CARD'];

export default function CartScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const requireAuth = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const { business, items, setQuantity, clear, pruneServices } = useCartStore();
  const [type, setType] = useState<OrderType>('PICKUP');
  const [payment, setPayment] = useState<OrderPaymentMethod>('PIX');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [coupon, setCoupon] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Quien entra a mitad de la compra encuentra ya puesto su teléfono.
  useEffect(() => {
    if (user?.phone) setPhone((current) => current || user.phone!);
  }, [user?.phone]);

  useEffect(() => {
    if (business && !business.hasPickup && business.hasDelivery) setType('DELIVERY');
  }, [business]);

  useEffect(() => {
    if (!business) return;
    let current = true;
    productsApi.cartProducts(useCartStore.getState().items.map(i => i.productId)).then(products => {
      if (current && pruneServices(products)) Alert.alert(t('marketplace.cart.title'), t('marketplace.cart.servicesRemoved'));
    }).catch(error => { if (current) Alert.alert(t('mobile.common.error'), apiErrorMessage(error) ?? t('marketplace.errors.action')); });
    return () => { current = false; };
  }, [business?.id, pruneServices, t]);

  if (!business || items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title={t('marketplace.cart.title')} />
        <View style={styles.empty}>
          <Ionicons name="cart-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{t('marketplace.cart.empty')}</Text>
          <Text style={styles.muted}>{t('marketplace.cart.emptyHint')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const subtotal = cartSubtotal(items);
  const fee = type === 'DELIVERY' ? business.deliveryFee : 0;
  const belowMin = business.minOrderValue > 0 && subtotal < business.minOrderValue;

  const submit = async () => {
    if (type === 'DELIVERY' && address.trim().length < 5) {
      Alert.alert(t('mobile.common.error'), t('marketplace.checkout.addressRequired'));
      return;
    }
    setSubmitting(true);
    try {
      const lines = items.map(i => ({ productId: i.productId, quantity: i.quantity }));
      const products = await productsApi.cartProducts(lines.map(i => i.productId));
      if (pruneServices(products)) { Alert.alert(t('marketplace.cart.title'), t('marketplace.cart.servicesRemoved')); return; }
      const currentCart = useCartStore.getState();
      if (currentCart.business?.id !== business.id || JSON.stringify(currentCart.items.map(i=>({productId:i.productId,quantity:i.quantity}))) !== JSON.stringify(lines)) {
        Alert.alert(t('marketplace.cart.title'), t('marketplace.cart.changed'));
        return;
      }
      const order = await ordersApi.create({
        businessId: business.id,
        type,
        paymentMethod: payment,
        items: lines,
        deliveryAddress: type === 'DELIVERY' ? address.trim() : undefined,
        customerPhone: phone.trim() || undefined,
        customerNotes: notes.trim() || undefined,
        couponCode: coupon.trim() || undefined,
      });
      clear();
      Alert.alert(t('marketplace.checkout.placedTitle'), t('marketplace.checkout.placed', { number: order.number }));
      navigation.replace('OrderDetail', { id: order.id });
    } catch (error) {
      Alert.alert(t('mobile.common.error'), apiErrorMessage(error) ?? t('marketplace.errors.action'));
    } finally {
      setSubmitting(false);
    }
  };

  const types = (['PICKUP', 'DELIVERY'] as OrderType[]).filter((v) => (v === 'PICKUP' ? business.hasPickup : business.hasDelivery));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('marketplace.cart.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{business.name}</Text>
            <TouchableOpacity onPress={clear}>
              <Text style={styles.link}>{t('marketplace.cart.clear')}</Text>
            </TouchableOpacity>
          </View>
          {items.map((item) => (
            <View key={item.productId} style={styles.item}>
              {item.image ? <Image source={{ uri: item.image }} style={styles.thumb} /> : <View style={[styles.thumb, { backgroundColor: colors.muted }]} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.muted}>{formatPrice(item.price * item.quantity)}</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity onPress={() => setQuantity(item.productId, item.quantity - 1)} style={styles.stepBtn} accessibilityLabel="-1">
                  <Ionicons name={item.quantity === 1 ? 'trash-outline' : 'remove'} size={16} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.qty}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => setQuantity(item.productId, item.quantity + 1)}
                  disabled={item.quantity >= item.maxQuantity}
                  style={[styles.stepBtn, item.quantity >= item.maxQuantity && { opacity: 0.3 }]}
                  accessibilityLabel="+1"
                >
                  <Ionicons name="add" size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('marketplace.checkout.howToReceive')}</Text>
          <View style={styles.options}>
            {types.map((value) => (
              <TouchableOpacity key={value} style={[styles.option, type === value && styles.optionActive]} onPress={() => setType(value)}>
                <Text style={[styles.optionText, type === value && styles.optionTextActive]}>{t(`marketplace.orderType.${value}`)}</Text>
                {value === 'DELIVERY' && (
                  <Text style={styles.muted}>{business.deliveryFee > 0 ? formatPrice(business.deliveryFee) : t('marketplace.catalog.freeDelivery')}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
          {type === 'DELIVERY' && (
            <>
              <Text style={styles.label}>{t('marketplace.checkout.address')}</Text>
              <TextInput style={styles.input} value={address} onChangeText={setAddress} maxLength={300} placeholder={t('marketplace.checkout.addressPlaceholder')} placeholderTextColor={colors.textMuted} />
            </>
          )}
          <Text style={styles.label}>{t('marketplace.checkout.phone')}</Text>
          <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('marketplace.checkout.payment')}</Text>
          <View style={styles.options}>
            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity key={method} style={[styles.option, styles.optionHalf, payment === method && styles.optionActive]} onPress={() => setPayment(method)}>
                <Text style={[styles.optionText, payment === method && styles.optionTextActive]}>{t(`marketplace.paymentMethod.${method}`)}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.muted}>{t('marketplace.checkout.paymentHint')}</Text>
          <Text style={styles.label}>{t('marketplace.checkout.notes')}</Text>
          <TextInput style={[styles.input, { minHeight: 60 }]} value={notes} onChangeText={setNotes} multiline maxLength={500} placeholder={t('marketplace.checkout.notesPlaceholder')} placeholderTextColor={colors.textMuted} />
          <Text style={styles.label}>{t('marketplace.checkout.coupon')}</Text>
          <TextInput style={styles.input} value={coupon} onChangeText={setCoupon} autoCapitalize="characters" maxLength={30} />
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.muted}>{t('marketplace.order.subtotal')}</Text>
            <Text>{formatPrice(subtotal)}</Text>
          </View>
          {type === 'DELIVERY' && (
            <View style={styles.rowBetween}>
              <Text style={styles.muted}>{t('marketplace.order.deliveryFee')}</Text>
              <Text>{formatPrice(fee)}</Text>
            </View>
          )}
          <View style={styles.rowBetween}>
            <Text style={styles.total}>{t('marketplace.order.total')}</Text>
            <Text style={styles.total}>{formatPrice(subtotal + fee)}</Text>
          </View>
          {coupon.trim() ? <Text style={styles.muted}>{t('marketplace.checkout.couponHint')}</Text> : null}
          {belowMin && <Text style={styles.warning}>{t('marketplace.checkout.belowMin', { value: formatPrice(business.minOrderValue) })}</Text>}
        </View>

        <Button title={submitting ? t('marketplace.checkout.placing') : t('marketplace.checkout.place')} onPress={() => requireAuth(submit)} loading={submitting} disabled={belowMin || submitting} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  emptyTitle: { ...typography.h3, color: colors.text },
  muted: { ...typography.caption, color: colors.textSecondary },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm, ...shadows.sm },
  cardTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { ...typography.caption, color: colors.error },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  thumb: { width: 48, height: 48, borderRadius: borderRadius.md },
  itemName: { ...typography.bodySmall, color: colors.text, fontWeight: '500' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stepBtn: { borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.full, padding: 4 },
  qty: { ...typography.body, minWidth: 20, textAlign: 'center' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 2 },
  optionHalf: { flexBasis: '45%' },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionText: { ...typography.bodySmall, color: colors.text },
  optionTextActive: { color: colors.primaryDark, fontWeight: '600' },
  label: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.sm, ...typography.bodySmall, color: colors.text },
  total: { ...typography.body, fontWeight: '700', color: colors.text },
  warning: { ...typography.caption, color: colors.secondaryDark, backgroundColor: colors.warningLight, padding: spacing.sm, borderRadius: borderRadius.md },
});
