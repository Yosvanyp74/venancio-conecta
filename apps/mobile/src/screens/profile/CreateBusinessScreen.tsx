import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography, borderRadius } from '@/theme';
import { businessesApi } from '@/api/businesses';
import { groupedCategories } from '@/types';
import { categoriesApi } from '@/api/categories';
import { slugify } from '@/utils/format';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import { BusinessType } from '@/types';
import { brand } from '../../../../../packages/brand/tokens';

const MAX_CATEGORIES = 3;

const makeSchema = (t: (key: string) => string) =>
  z.object({
    name: z.string().trim().min(2, t('mobile.createBusiness.validation.name')),
    description: z.string().optional(),
    phone: z.string().trim().min(6, t('mobile.createBusiness.validation.phone')),
    whatsapp: z.string().optional(),
    email: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\S+@\S+\.\S+$/.test(v), t('mobile.createBusiness.validation.email')),
    address: z.string().trim().min(3, t('mobile.createBusiness.validation.address')),
    city: z.string().trim().min(2, t('mobile.createBusiness.validation.city')),
    state: z.string().trim().min(2, t('mobile.createBusiness.validation.state')),
  });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export default function CreateBusinessScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const schema = useMemo(() => makeSchema(t), [t]);

  const [businessType, setBusinessType] = useState<BusinessType>(BusinessType.RETAIL);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [coords, setCoords] = useState(brand.defaultCoords);
  const [locationShared, setLocationShared] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      phone: '',
      whatsapp: '',
      email: '',
      address: '',
      city: brand.defaultCity,
      state: brand.defaultState,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: FormData) =>
      businessesApi.create({
        name: data.name,
        // El sufijo evita choques de slug entre negocios con el mismo nombre.
        slug: `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`,
        description: data.description || undefined,
        businessType,
        phone: data.phone,
        whatsapp: data.whatsapp || undefined,
        email: data.email || undefined,
        address: data.address,
        city: data.city,
        state: data.state,
        latitude: coords.latitude,
        longitude: coords.longitude,
        categoryIds: categoryIds.length ? categoryIds : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businesses'] });
      queryClient.invalidateQueries({ queryKey: ['merchant', 'businesses'] }); // aparece la pestaña del comerciante
      Alert.alert(
        t('mobile.createBusiness.successTitle'),
        t('mobile.createBusiness.successMessage'),
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? err?.message;
      const detail = Array.isArray(msg) ? msg.join(', ') : (msg ?? '');
      Alert.alert(t('mobile.common.error'), t('mobile.createBusiness.failed', { detail }));
    },
  });

  const shareLocation = async () => {
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) throw new Error('denied');
      const position = await Location.getCurrentPositionAsync({});
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocationShared(true);
    } catch {
      setLocationShared(false);
      Alert.alert(t('mobile.createBusiness.location'), t('mobile.createBusiness.locationDenied'));
    }
  };

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) =>
      prev.includes(id)
        ? prev.filter((c) => c !== id)
        : prev.length < MAX_CATEGORIES
          ? [...prev, id]
          : prev,
    );
  };

  const field = (
    name: keyof FormData,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value } }) => (
        <Input
          label={label}
          value={value ?? ''}
          onChangeText={onChange}
          onBlur={onBlur}
          error={errors[name]?.message}
          {...props}
        />
      )}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('mobile.createBusiness.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>{t('mobile.createBusiness.intro')}</Text>

          {field('name', t('mobile.createBusiness.name'), {
            placeholder: t('mobile.createBusiness.namePlaceholder'),
            leftIcon: 'storefront-outline',
            maxLength: 100,
          })}

          <Text style={styles.label}>{t('mobile.createBusiness.type')}</Text>
          <View style={styles.chipRow}>
            {Object.values(BusinessType).map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.chip, businessType === type && styles.chipActive]}
                onPress={() => setBusinessType(type)}
              >
                <Text style={[styles.chipText, businessType === type && styles.chipTextActive]}>
                  {t(`mobile.enums.businessType.${type}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {field('description', t('mobile.createBusiness.description'), {
            placeholder: t('mobile.createBusiness.descriptionPlaceholder'),
            multiline: true,
            numberOfLines: 3,
            maxLength: 2000,
          })}

          {categories && categories.length > 0 && (
            <>
              <Text style={styles.label}>{t('mobile.createBusiness.categories')}</Text>
              <View style={styles.chipRow}>
                {groupedCategories(categories).map((c) => {
                  const active = categoryIds.includes(c.id);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => toggleCategory(c.id)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>{t('mobile.createBusiness.contact')}</Text>
          {field('phone', t('mobile.createBusiness.phone'), {
            keyboardType: 'phone-pad',
            leftIcon: 'call-outline',
          })}
          {field('whatsapp', t('mobile.createBusiness.whatsapp'), {
            keyboardType: 'phone-pad',
            leftIcon: 'logo-whatsapp',
          })}
          {field('email', t('mobile.createBusiness.emailLabel'), {
            keyboardType: 'email-address',
            autoCapitalize: 'none',
            leftIcon: 'mail-outline',
          })}

          <Text style={styles.sectionTitle}>{t('mobile.createBusiness.location')}</Text>
          {field('address', t('mobile.createBusiness.address'), {
            placeholder: t('mobile.createBusiness.addressPlaceholder'),
            leftIcon: 'location-outline',
          })}
          {field('city', t('mobile.createBusiness.city'))}
          {field('state', t('mobile.createBusiness.state'), { autoCapitalize: 'characters' })}

          <TouchableOpacity style={styles.locationButton} onPress={shareLocation}>
            <Ionicons
              name={locationShared ? 'checkmark-circle' : 'navigate-outline'}
              size={20}
              color={locationShared ? colors.success : colors.primary}
            />
            <Text style={styles.locationButtonText}>
              {locationShared
                ? t('mobile.createBusiness.locationSaved')
                : t('mobile.createBusiness.useMyLocation')}
            </Text>
          </TouchableOpacity>

          <Button
            title={t('mobile.createBusiness.submit')}
            onPress={handleSubmit((data) => createMutation.mutate(data))}
            loading={createMutation.isPending}
            style={{ marginTop: spacing.lg }}
          />
          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h3, color: colors.text },
  content: { padding: spacing.md },
  intro: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.md },
  label: { ...typography.bodySmall, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.bodySmall, color: colors.textSecondary },
  chipTextActive: { color: colors.white, fontWeight: '600' },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  locationButtonText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
});
