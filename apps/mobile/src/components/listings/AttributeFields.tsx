import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import ChoiceChips from '@/components/listings/ChoiceChips';
import OptionPicker from '@/components/listings/OptionPicker';
import { useVehicleCatalog } from '@/hooks/useListingFields';
import { borderRadius, colors, spacing, typography } from '@/theme';
import {
  FIELD_MAX_COUNT, fieldLabelWithUnit, fieldOptions, fieldValue, visibleFields, withField,
  type ListingAttributes, type ListingField,
} from '@/types';

type Props = {
  fields: ListingField[];
  /** Campo que hay que revisar. */
  invalid?: string;
} & (
  | { filtering?: false; values: ListingAttributes; onChange: (values: ListingAttributes) => void }
  | { filtering: true; values: Record<string, string>; onChange: (values: Record<string, string>) => void }
);

const MAX_CHIPS = 8;
const digits = (text: string) => text.replace(/\D/g, '').slice(0, 9);

/** Los datos propios de una categoría, para publicar o (con `filtering`) para filtrar. */
export default function AttributeFields({ fields, invalid, filtering, values, onChange }: Props) {
  const { t } = useTranslation();
  const catalog = useVehicleCatalog(fields);
  const set = (key: string, value: string | number | undefined) =>
    (onChange as (v: ListingAttributes) => void)(withField<string | number>(fields, values, key, value, filtering));

  const control = (field: ListingField) => {
    const value = values[field.key];
    const label = fieldLabelWithUnit(field, t);
    const isInvalid = invalid === field.key;

    if (field.kind === 'text') {
      return <TextInput style={[styles.input, isInvalid && styles.invalid]} value={String(value ?? '')} onChangeText={(v) => set(field.key, v)} maxLength={60} accessibilityLabel={label} />;
    }

    if (field.kind === 'number') {
      if (!filtering) {
        return (
          <TextInput
            style={[styles.input, isInvalid && styles.invalid]}
            value={String(value ?? '')}
            onChangeText={(v) => set(field.key, digits(v) ? Number(digits(v)) : undefined)}
            keyboardType="number-pad"
            accessibilityLabel={label}
          />
        );
      }
      const [min = '', max = ''] = String(value ?? '').split('-');
      const range = (from: string, to: string) => set(field.key, from || to ? `${from}-${to}` : undefined);
      return (
        <View style={styles.range}>
          <TextInput style={[styles.input, styles.half]} value={min} onChangeText={(v) => range(digits(v), max)} placeholder={t('common.fields.from')} placeholderTextColor={colors.textMuted} keyboardType="number-pad" accessibilityLabel={`${label}, ${t('common.fields.from')}`} />
          <TextInput style={[styles.input, styles.half]} value={max} onChangeText={(v) => range(min, digits(v))} placeholder={t('common.fields.to')} placeholderTextColor={colors.textMuted} keyboardType="number-pad" accessibilityLabel={`${label}, ${t('common.fields.to')}`} />
        </View>
      );
    }

    if (field.kind === 'count') {
      const numbers = Array.from({ length: FIELD_MAX_COUNT + 1 }, (_, i) => i).slice(filtering ? 1 : 0);
      return (
        <ChoiceChips
          options={numbers.map((n) => ({ value: String(n), label: filtering ? `${n}+` : fieldValue(field, n, t) }))}
          selected={value === undefined ? [] : [String(value)]}
          onPress={(v) => set(field.key, v === String(value) ? undefined : filtering ? v : Number(v))}
        />
      );
    }

    const options = fieldOptions(field, values, catalog.data).map((o) => ({ value: o, label: fieldValue(field, o, t) }));
    if (field.catalog || options.length > MAX_CHIPS) {
      return (
        <OptionPicker
          title={fieldLabelWithUnit(field, t)}
          value={value as string | undefined}
          options={options}
          onChange={(v) => set(field.key, v)}
          filtering={filtering}
          invalid={isInvalid}
          isLoading={!!field.catalog && !catalog.data}
          isError={!!field.catalog && catalog.isError && !catalog.isFetching}
          onRetry={() => { void catalog.refetch(); }}
        />
      );
    }
    // Al filtrar se pueden marcar varias: «casa o apartamento».
    const selected = value === undefined ? [] : String(value).split(',');
    const toggle = (v: string) => {
      const next = selected.includes(v) ? selected.filter((s) => s !== v) : filtering ? [...selected, v] : [v];
      set(field.key, next.join(',') || undefined);
    };
    return <ChoiceChips options={options} selected={selected} onPress={toggle} />;
  };

  return (
    <>
      {visibleFields(fields, values, filtering).map((field) => (
        <View key={field.key} style={styles.field}>
          <Text style={styles.label}>
            {fieldLabelWithUnit(field, t)}
            {!filtering && !field.required && <Text style={styles.optional}>{`  ${t('common.fields.optional')}`}</Text>}
          </Text>
          {control(field)}
          {invalid === field.key && <Text style={styles.error}>{t('common.fields.missing', { field: fieldLabelWithUnit(field, t) })}</Text>}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.lg },
  label: { ...typography.bodySmall, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  optional: { ...typography.caption, fontWeight: '400', color: colors.textSecondary },
  input: { ...typography.body, color: colors.text, minHeight: 48, paddingHorizontal: spacing.md, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.backgroundSecondary },
  invalid: { borderColor: colors.error },
  range: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
});
