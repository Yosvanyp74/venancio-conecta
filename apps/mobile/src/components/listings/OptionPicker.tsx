import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { FIELD_OTHER } from '@/types';

interface Props {
  title: string;
  value?: string;
  options: { value: string; label: string }[];
  onChange: (value: string | undefined) => void;
  /** En un filtro, vacío es «Cualquiera». */
  filtering?: boolean;
  invalid?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Una opción de una lista larga, con buscador (marcas, modelos, tallas). */
export default function OptionPicker({ title, value, options, onChange, filtering, invalid, isLoading, isError, onRetry }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const close = () => {
    setOpen(false);
    setText('');
  };
  const empty = t(filtering ? 'common.fields.any' : 'common.fields.choose');
  const query = plain(text.trim());
  // «Otro» no se esconde al buscar: es la salida cuando la marca no está.
  const found = options.filter((o) => plain(o.label).includes(query) || (!filtering && o.value === FIELD_OTHER));
  const nothing = !!query && !found.some((o) => o.value !== FIELD_OTHER);
  const rows = value && !query ? [{ value: '', label: filtering ? empty : t('common.actions.clear') }, ...found] : found;

  return (
    <>
      <TouchableOpacity
        style={[styles.field, invalid && styles.invalid]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityValue={{ text: options.find((o) => o.value === value)?.label ?? value ?? empty }}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
          {options.find((o) => o.value === value)?.label ?? value ?? empty}
        </Text>
        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
            <View style={styles.header}>
              <Text style={styles.title}>{title}</Text>
              <TouchableOpacity onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('common.actions.close')}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {isError ? (
              <ErrorState onRetry={onRetry} />
            ) : isLoading ? (
              <ActivityIndicator color={colors.primary} style={{ padding: spacing.xl }} />
            ) : (
              <>
                {options.length > 15 && (
                  <TextInput
                    style={styles.search}
                    value={text}
                    onChangeText={setText}
                    placeholder={t('common.fields.search')}
                    placeholderTextColor={colors.textMuted}
                    autoCorrect={false}
                  />
                )}
                {nothing && <Text style={styles.nothing}>{t(filtering ? 'common.fields.noMatchesFilter' : 'common.fields.noMatches')}</Text>}
                <FlatList
                  data={rows}
                  keyExtractor={(o) => o.value}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => {
                    const selected = item.value === (value ?? '');
                    return (
                      <TouchableOpacity
                        style={styles.option}
                        onPress={() => {
                          onChange(item.value || undefined);
                          close();
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.optionText, selected && styles.selected]}>{item.label}</Text>
                        {selected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.backgroundSecondary },
  invalid: { borderColor: colors.error },
  value: { ...typography.body, color: colors.text, flex: 1 },
  placeholder: { color: colors.textMuted },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: { height: '80%', backgroundColor: colors.white, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  search: { ...typography.body, color: colors.text, minHeight: 48, paddingHorizontal: spacing.md, marginBottom: spacing.sm, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border },
  nothing: { ...typography.bodySmall, color: colors.textSecondary, paddingVertical: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optionText: { ...typography.body, color: colors.text, flex: 1 },
  selected: { color: colors.primary, fontWeight: '600' },
});
