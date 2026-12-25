import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { listingsApi } from '@/api/listings';
import { uploadsApi } from '@/api/uploads';
import { prepareImage } from '@/utils/prepareImage';
import { categoriesApi } from '@/api/categories';
import { settingsApi, DEFAULT_MAX_IMAGES } from '@/api/settings';
import AttributeFields from '@/components/listings/AttributeFields';
import ChoiceChips from '@/components/listings/ChoiceChips';
import { useListingFields } from '@/hooks/useListingFields';
import NeighborhoodPicker from '@/components/common/NeighborhoodPicker';
import { useAuthStore } from '@/store/authStore';
import { useTranslation } from 'react-i18next';
import { childCategories, fieldLabel, groupedCategories, invalidField, type ListingAttributes } from '@/types';
import type { HomeStackParamList, Listing } from '@/types';
import { parsePrice } from '@/utils/format';

type NavigationProp = StackNavigationProp<HomeStackParamList>;

const makeListingSchema = (t: (key: string) => string) =>
  z.object({
    title: z.string().min(3, t('mobile.createListing.validation.title')),
    description: z.string().min(10, t('mobile.createListing.validation.description')),
    categoryId: z.string().min(1, t('mobile.createListing.validation.category')),
    type: z.enum(['PRODUCT', 'SERVICE', 'VEHICLE', 'PROPERTY']),
    price: z.number({ message: t('common.editListing.badPrice') }).min(0, t('mobile.createListing.validation.price')).optional(),
    currency: z.string(),
    isNegotiable: z.boolean(),
    condition: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    neighborhood: z.string().optional(),
  });

type ListingFormData = z.infer<ReturnType<typeof makeListingSchema>>;

type SelectedImage = {
  uri: string;
  fileName?: string | null;
  mimeType?: string;
  /** Ya está en el servidor: al editar, las fotos que tenía el anuncio. */
  url?: string;
};

const TYPE_OPTIONS: { value: ListingFormData['type'] }[] = [
  { value: 'PRODUCT' },
  { value: 'SERVICE' },
  { value: 'VEHICLE' },
  { value: 'PROPERTY' },
];

// Mismo conjunto que la web (CONDITIONS en web-client/src/lib/utils/constants.ts).
const CONDITION_OPTIONS = [
  { value: 'NEW' },
  { value: 'LIKE_NEW' },
  { value: 'GOOD' },
  { value: 'FAIR' },
  { value: 'POOR' },
];

/** Publicar un anuncio o, con `listing`, editarlo. */
export function ListingForm({ listing }: { listing?: Listing }) {
  const navigation = useNavigation<NavigationProp>();
  const { t } = useTranslation();
  const listingSchema = useMemo(() => makeListingSchema(t), [t]);
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>(() => listing?.images?.map(({ url }) => ({ uri: url, url })) ?? []);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const { data: publicSettings } = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: () => settingsApi.getPublic(),
    staleTime: 5 * 60 * 1000,
  });
  const maxImages = publicSettings?.maxImagesPerListing ?? DEFAULT_MAX_IMAGES;

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: listing?.title ?? '',
      description: listing?.description ?? '',
      categoryId: listing?.categoryId ?? '',
      type: TYPE_OPTIONS.find((o) => o.value === listing?.type)?.value ?? 'PRODUCT',
      price: listing ? Number(listing.price) : undefined,
      currency: listing?.currency ?? 'BRL',
      isNegotiable: listing?.isNegotiable ?? false,
      condition: listing?.condition ?? undefined,
      city: listing?.city ?? '',
      state: listing?.state ?? '',
      neighborhood: (listing ? listing.neighborhood : useAuthStore.getState().user?.neighborhood) ?? undefined,
    },
  });
  // El texto tal como se escribe: así se pueden poner los centavos.
  const [priceText, setPriceText] = useState(listing ? String(Number(listing.price)).replace('.', ',') : '');

  const selectedCategoryId = watch('categoryId');
  const selectedType = watch('type');
  const selectedCondition = watch('condition');
  const isNegotiable = watch('isNegotiable');
  const selectedCategory = categories?.find((c) => c.id === selectedCategoryId);

  const rootId = selectedCategory?.parentId ?? selectedCategory?.id;
  const subcategories = rootId ? childCategories(categories, rootId) : [];
  const { own, isLoaded: fieldsLoaded, isError: fieldsFailed, refetch: reloadFields } = useListingFields(selectedCategoryId);
  const [attributes, setAttributes] = useState<ListingAttributes>({ ...(listing?.attributes as ListingAttributes | null) });
  const [invalid, setInvalid] = useState<string>();

  const pickCategory = (id: string) => {
    if (id === selectedCategoryId) return;
    setValue('categoryId', id, { shouldValidate: true });
    setAttributes({});
    setInvalid(undefined);
  };

  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: async (data: ListingFormData) => {
      let imageUrls: string[] = [];

      const added = selectedImages.filter((image) => !image.url);
      if (added.length > 0) {
        try {
          const formData = new FormData();
          // De una en una para no gastar memoria con varias fotos grandes a la vez.
          for (const image of added) {
            formData.append('files', (await prepareImage(image)) as any);
          }
          const result = await uploadsApi.uploadImages(formData);
          imageUrls = result.urls ?? [];
        } catch (uploadErr: any) {
          const msg = uploadErr?.response?.data?.message;
          const detail = Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? uploadErr?.message ?? t('mobile.createListing.unknownError'));
          throw new Error(t('mobile.createListing.uploadFailed', { detail }));
        }
      }

      const type = own.type ?? data.type;
      if (listing) {
        const uploaded = [...imageUrls];
        return listingsApi.update(listing.id, {
          ...data,
          type,
          price: data.price ?? 0,
          condition: (own.condition && data.condition) || null,
          city: data.city?.trim() || null,
          state: data.state?.trim() || null,
          neighborhood: data.neighborhood || null,
          attributes,
          imageUrls: selectedImages.flatMap((image) => image.url ?? uploaded.shift() ?? []),
        });
      }
      return listingsApi.create({
        ...data,
        type,
        condition: own.condition ? data.condition : undefined,
        attributes,
        imageUrls,
      } as any);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['myListings'] });
      if (listing) {
        queryClient.invalidateQueries({ queryKey: ['listing', listing.id] });
        queryClient.invalidateQueries({ queryKey: ['listings'] });
        const inReview = saved.status === 'PENDING_APPROVAL';
        Alert.alert(t('common.editListing.saved'), inReview ? t('common.editListing.inReview') : undefined, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
        return;
      }
      Alert.alert(t('mobile.createListing.successTitle'), t(saved.status === 'PENDING_APPROVAL' ? 'common.ownListing.pending' : 'mobile.createListing.successMessage'), [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? err?.message;
      const detail = Array.isArray(msg) ? msg.join(', ') : (msg ?? t('mobile.createListing.tryAgain'));
      Alert.alert(t('mobile.common.error'), listing ? `${t('common.editListing.failed')} ${detail}` : t('mobile.createListing.createFailed', { detail }));
    },
  });

  const pickImages = async () => {
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) {
      Alert.alert(t('mobile.createListing.permissionTitle'), t('mobile.createListing.permissionMessage'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      // Original en JPEG (no HEIC); prepareImage la reduce y comprime una sola vez.
      quality: 1,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      selectionLimit: Math.max(maxImages - selectedImages.length, 1),
    });

    if (!result.canceled && result.assets) {
      setSelectedImages((prev) => [
        ...prev,
        ...result.assets.map((a) => ({
          uri: a.uri,
          fileName: a.fileName,
          mimeType: a.mimeType,
        })),
      ]);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = (data: ListingFormData) => {
    if (!fieldsLoaded) {
      Alert.alert(t('mobile.common.error'), t('common.fields.loadFailed'));
      void reloadFields();
      return;
    }
    const wrong = invalidField(own.fields, attributes);
    setInvalid(wrong?.key);
    if (wrong) {
      Alert.alert(t('mobile.common.error'), t('common.fields.missing', { field: fieldLabel(wrong, t) }));
      return;
    }
    saveMutation.mutate(data);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t(listing ? 'common.editListing.title' : 'mobile.createListing.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.formContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Quien busca ayudantes no vende nada: va al formulario de trabajos por días. */}
          {!listing && (
            <TouchableOpacity
              style={styles.dayJobLink}
              onPress={() => (navigation as any).navigate('ProfileTab', { screen: 'DayJobForm', initial: false })}
              accessibilityRole="button"
            >
              <Ionicons name="people-outline" size={22} color={colors.primary} />
              <Text style={styles.dayJobText}>{t('mobile.dayJobs.fromListing')}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          {/* Image Picker */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.createListing.photos')} ({selectedImages.length}/{maxImages})</Text>
            <View style={styles.imagesGrid}>
              {selectedImages.map((image, index) => (
                <View key={index} style={styles.imageItem}>
                  <Image source={{ uri: image.uri }} style={styles.imagePreview} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={22} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
              {selectedImages.length < maxImages && (
                <TouchableOpacity style={styles.addImageButton} onPress={pickImages}>
                  <Ionicons name="camera-outline" size={28} color={colors.textMuted} />
                  <Text style={styles.addImageText}>{t('mobile.createListing.add')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Title */}
          <View style={styles.section}>
            <Text style={styles.label}>{t('mobile.createListing.titleLabel')}</Text>
            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, errors.title && styles.inputError]}
                  placeholder={t('mobile.createListing.titlePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  maxLength={120}
                />
              )}
            />
            {errors.title && <Text style={styles.errorText}>{errors.title.message}</Text>}
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.label}>{t('mobile.createListing.descriptionLabel')}</Text>
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, styles.textArea, errors.description && styles.inputError]}
                  placeholder={t('mobile.createListing.descriptionPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              )}
            />
            {errors.description && (
              <Text style={styles.errorText}>{errors.description.message}</Text>
            )}
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={styles.label}>{t('mobile.createListing.categoryLabel')}</Text>
            <TouchableOpacity
              style={[styles.input, styles.selectInput, errors.categoryId && styles.inputError]}
              onPress={() => setShowCategoryModal(true)}
            >
              <Text
                style={[
                  styles.selectText,
                  !selectedCategory && { color: colors.textMuted },
                ]}
              >
                {selectedCategory?.name ?? t('mobile.createListing.categoryPlaceholder')}
              </Text>
              <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            {errors.categoryId && (
              <Text style={styles.errorText}>{errors.categoryId.message}</Text>
            )}
          </View>

          {/* Datos propios de la categoría */}
          {subcategories.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('common.fields.subcategory')}</Text>
              <ChoiceChips options={subcategories.map((c) => ({ value: c.id, label: c.name }))} selected={[selectedCategoryId]} onPress={pickCategory} />
              {selectedCategory?.id === rootId && <Text style={styles.hint}>{t('common.fields.subcategoryHint')}</Text>}
            </View>
          )}
          {!!selectedCategoryId && fieldsFailed && !fieldsLoaded && (
            <TouchableOpacity style={styles.section} onPress={() => { void reloadFields(); }} accessibilityRole="button">
              <Text style={styles.errorText}>{t('common.fields.loadFailed')}</Text>
              <Text style={styles.retry}>{t('mobile.common.retry')}</Text>
            </TouchableOpacity>
          )}
          <AttributeFields
            fields={own.fields}
            values={attributes}
            invalid={invalid}
            onChange={(next) => {
              setAttributes(next);
              setInvalid(undefined);
            }}
          />

          {/* Type */}
          {!own.type && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('mobile.createListing.typeLabel')}</Text>
              <View style={styles.chipRow}>
                {TYPE_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.chip,
                      selectedType === option.value && styles.chipActive,
                    ]}
                    onPress={() => setValue('type', option.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedType === option.value && styles.chipTextActive,
                      ]}
                    >
                      {t(`mobile.enums.listingType.${option.value}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Price */}
          <View style={styles.section}>
            <Text style={styles.label}>{t('mobile.createListing.priceLabel')}</Text>
            <View style={styles.priceRow}>
              <Controller
                control={control}
                name="currency"
                render={({ field: { value } }) => (
                  <View style={styles.currencyBadge}>
                    <Text style={styles.currencyText}>{value}</Text>
                  </View>
                )}
              />
              <Controller
                control={control}
                name="price"
                render={({ field: { onChange, onBlur } }) => (
                  <TextInput
                    style={[styles.input, styles.priceInput, errors.price && styles.inputError]}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    value={priceText}
                    onBlur={onBlur}
                    onChangeText={(text) => {
                      setPriceText(text);
                      onChange(parsePrice(text));
                    }}
                    keyboardType="decimal-pad"
                  />
                )}
              />
            </View>

            {errors.price && <Text style={styles.errorText}>{errors.price.message}</Text>}

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{t('mobile.createListing.negotiable')}</Text>
              <Controller
                control={control}
                name="isNegotiable"
                render={({ field: { onChange, value } }) => (
                  <Switch
                    value={value}
                    onValueChange={onChange}
                    trackColor={{ false: colors.border, true: colors.primaryLight }}
                    thumbColor={value ? colors.primary : colors.white}
                  />
                )}
              />
            </View>
          </View>

          {/* Condition */}
          {own.condition && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('mobile.createListing.conditionLabel')}</Text>
              <View style={styles.chipRow}>
                {CONDITION_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.chip,
                      selectedCondition === option.value && styles.chipActive,
                    ]}
                    onPress={() => setValue('condition', option.value)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedCondition === option.value && styles.chipTextActive,
                      ]}
                    >
                      {t(`mobile.enums.condition.${option.value.toLowerCase()}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Location */}
          <View style={styles.section}>
            <Text style={styles.label}>{t('mobile.createListing.locationLabel')}</Text>
            <Controller
              control={control}
              name="neighborhood"
              render={({ field: { onChange, value } }) => (
                <View style={{ marginBottom: spacing.sm }}>
                  <NeighborhoodPicker variant="field" value={value} onChange={onChange} />
                </View>
              )}
            />
            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder={t('mobile.createListing.city')}
                  placeholderTextColor={colors.textMuted}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />
            <View style={{ height: spacing.sm }} />
            <Controller
              control={control}
              name="state"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder={t('mobile.createListing.state')}
                  placeholderTextColor={colors.textMuted}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                />
              )}
            />
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitButton, saveMutation.isPending && styles.submitButtonDisabled]}
            onPress={() => { void handleSubmit(onSubmit)(); }}
            disabled={saveMutation.isPending}
            activeOpacity={0.8}
          >
            {saveMutation.isPending ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>{t(listing ? 'common.actions.save' : 'mobile.createListing.submit')}</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Modal */}
      <Modal visible={showCategoryModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCategoryModal(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('mobile.createListing.selectCategory')}</Text>
            <FlatList
              data={groupedCategories(categories)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    pickCategory(item.id);
                    setShowCategoryModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      !!item.parentId && styles.modalOptionChild,
                      selectedCategoryId === item.id && styles.modalOptionTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {selectedCategoryId === item.id && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              style={{ maxHeight: 400 }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const CreateListingScreen: React.FC = () => <ListingForm />;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  dayJobLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primarySoft,
  },
  dayJobText: { ...typography.bodySmall, fontWeight: '600', color: colors.primary, flex: 1 },
  formContent: {
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...typography.body,
    color: colors.text,
  },
  inputError: {
    borderColor: colors.error,
  },
  textArea: {
    minHeight: 100,
    paddingTop: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs,
  },
  hint: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
  retry: { ...typography.bodySmall, fontWeight: '600', color: colors.primary, marginTop: spacing.xs },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.white,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  currencyBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
  },
  currencyText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  priceInput: {
    flex: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  toggleLabel: {
    ...typography.body,
    color: colors.text,
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  imageItem: {
    width: 90,
    height: 90,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: colors.white,
    borderRadius: borderRadius.full,
  },
  addImageButton: {
    width: 90,
    height: 90,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  submitButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalOptionChild: {
    paddingLeft: spacing.lg,
    color: colors.textSecondary,
  },
  modalOptionText: {
    ...typography.body,
    color: colors.text,
  },
  modalOptionTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default CreateListingScreen;
