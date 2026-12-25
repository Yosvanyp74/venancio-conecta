import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { categoriesApi } from '@/api/categories';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import AttributeFields from '@/components/listings/AttributeFields';
import ChoiceChips from '@/components/listings/ChoiceChips';
import { useListingFields } from '@/hooks/useListingFields';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { childCategories, countFilters, keepPrice, NO_FILTERS, rootCategories, type ListingFilters as Filters } from '@/types';

// Mismo conjunto que al publicar.
const CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR'];
const digits = (text: string) => text.replace(/\D/g, '').slice(0, 9) || undefined;

interface Props {
  categoryId?: string;
  value: Filters;
  /** La categoría también puede cambiar aquí: «Vehículos» → «Autos». */
  onChange: (value: Filters, categoryId: string | undefined) => void;
}

/** Botón «Filtros» y su hoja: precio, estado y los datos propios de la categoría. */
export default function ListingFilters({ categoryId, value, onChange }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [draftCategory, setDraftCategory] = useState(categoryId);
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => categoriesApi.getAll() });
  const { own, isLoaded, isError, refetch } = useListingFields(draftCategory);

  const current = categories?.find((c) => c.id === draftCategory);
  const rootId = current?.parentId ?? current?.id;
  const children = rootId ? childCategories(categories, rootId) : [];
  const categoryOptions = rootId
    ? children.length > 0 ? [{ value: rootId, label: t('mobile.categoryListings.all') }, ...children.map((c) => ({ value: c.id, label: c.name }))] : []
    : rootCategories(categories).map((c) => ({ value: c.id, label: c.name }));

  const count = countFilters(value);
  const show = () => {
    setDraft(value);
    setDraftCategory(categoryId);
    setOpen(true);
  };
  const pickCategory = (id: string) => {
    if (id === draftCategory) return;
    setDraftCategory(id);
    setDraft(keepPrice(draft));
  };
  const apply = () => {
    onChange(draft, draftCategory);
    setOpen(false);
  };

  return (
    <>
      <TouchableOpacity style={[styles.chip, count > 0 && styles.chipActive]} onPress={show} accessibilityRole="button">
        <Ionicons name="options-outline" size={16} color={count > 0 ? colors.white : colors.primary} />
        <Text style={[styles.chipText, count > 0 && { color: colors.white }]}>
          {count > 0 ? t('common.fields.filterCount', { count }) : t('common.fields.title')}
        </Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
            <View style={styles.header}>
              <Text style={styles.title}>{current ? current.name : t('common.fields.title')}</Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('common.actions.close')}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.body}>
              {categoryOptions.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.label}>{t(rootId ? 'common.fields.subcategory' : 'mobile.listings.category')}</Text>
                  <ChoiceChips options={categoryOptions} selected={draftCategory ? [draftCategory] : []} onPress={pickCategory} />
                </View>
              )}

              {isError && !isLoaded && <ErrorState onRetry={refetch} />}
              <AttributeFields filtering fields={own.fields} values={draft.attributes} onChange={(attributes) => setDraft({ ...draft, attributes })} />

              <View style={styles.block}>
                <Text style={styles.label}>{`${t('common.fields.price')} (R$)`}</Text>
                <View style={styles.range}>
                  <TextInput style={styles.input} value={draft.minPrice ?? ''} onChangeText={(v) => setDraft({ ...draft, minPrice: digits(v) })} placeholder={t('common.fields.from')} placeholderTextColor={colors.textMuted} keyboardType="number-pad" accessibilityLabel={`${t('common.fields.price')}, ${t('common.fields.from')}`} />
                  <TextInput style={styles.input} value={draft.maxPrice ?? ''} onChangeText={(v) => setDraft({ ...draft, maxPrice: digits(v) })} placeholder={t('common.fields.to')} placeholderTextColor={colors.textMuted} keyboardType="number-pad" accessibilityLabel={`${t('common.fields.price')}, ${t('common.fields.to')}`} />
                </View>
              </View>

              {own.condition && (
                <View style={styles.block}>
                  <Text style={styles.label}>{t('common.fields.condition')}</Text>
                  <ChoiceChips
                    options={CONDITIONS.map((c) => ({ value: c, label: t(`mobile.enums.condition.${c.toLowerCase()}`) }))}
                    selected={draft.condition ? [draft.condition] : []}
                    onPress={(c) => setDraft({ ...draft, condition: c === draft.condition ? undefined : c })}
                  />
                </View>
              )}
            </ScrollView>
            {countFilters(draft) > 0 && (
              <TouchableOpacity style={styles.clear} onPress={() => setDraft(NO_FILTERS)} accessibilityRole="button">
                <Text style={styles.clearText}>{t('common.fields.clear')}</Text>
              </TouchableOpacity>
            )}
            <Button title={t('common.fields.apply')} onPress={apply} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.bodySmall, color: colors.text },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { maxHeight: '90%', backgroundColor: colors.white, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  body: { flexGrow: 0, marginBottom: spacing.sm },
  block: { marginBottom: spacing.lg },
  label: { ...typography.bodySmall, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  range: { flexDirection: 'row', gap: spacing.sm },
  input: { ...typography.body, color: colors.text, flex: 1, minHeight: 48, paddingHorizontal: spacing.md, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.backgroundSecondary },
  clear: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  clearText: { ...typography.bodySmall, fontWeight: '600', color: colors.primary },
});
