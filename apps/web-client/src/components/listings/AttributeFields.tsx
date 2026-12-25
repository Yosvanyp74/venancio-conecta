'use client';

import { useTranslation } from 'react-i18next';
import { useVehicleCatalog } from '@/lib/hooks/useListingFields';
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
export function AttributeFields({ fields, invalid, filtering, values, onChange }: Props) {
  const { t } = useTranslation();
  const catalog = useVehicleCatalog(fields);
  const set = (key: string, value: string | number | undefined) =>
    (onChange as (v: ListingAttributes) => void)(withField<string | number>(fields, values, key, value, filtering));

  const control = (field: ListingField, id: string) => {
    const value = values[field.key];
    const label = fieldLabelWithUnit(field, t);

    // Al filtrar se aplica al salir del campo o con Intro, no en cada letra. `key`: se rehace si el filtro cambia desde fuera.
    const typed = (current: string, apply: (v: string) => void, extra: { placeholder?: string; label: string; numeric: boolean; id?: string }) => {
      const clean = (v: string) => (extra.numeric ? digits(v) : v);
      const common = {
        id: extra.id,
        className: 'input-field',
        placeholder: extra.placeholder,
        'aria-label': extra.label,
        'aria-invalid': invalid === field.key || undefined,
        inputMode: extra.numeric ? ('numeric' as const) : undefined,
        maxLength: 60,
      };
      if (!filtering) return <input {...common} value={current} onChange={(e) => apply(clean(e.target.value))} />;
      return (
        <input
          {...common}
          key={current}
          defaultValue={current}
          onBlur={(e) => { if (clean(e.target.value).trim() !== current) apply(clean(e.target.value).trim()); }}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
      );
    };

    if (field.kind === 'text') return typed(String(value ?? ''), (v) => set(field.key, v), { label, numeric: false, id });

    if (field.kind === 'number') {
      if (!filtering) return typed(String(value ?? ''), (v) => set(field.key, v ? Number(v) : undefined), { label, numeric: true, id });
      const [min = '', max = ''] = String(value ?? '').split('-');
      const range = (from: string, to: string) => set(field.key, from || to ? `${from}-${to}` : undefined);
      return (
        <div className="grid grid-cols-2 gap-2">
          <div>{typed(min, (v) => range(v, max), { placeholder: t('common.fields.from'), label: `${label}, ${t('common.fields.from')}`, numeric: true, id })}</div>
          <div>{typed(max, (v) => range(min, v), { placeholder: t('common.fields.to'), label: `${label}, ${t('common.fields.to')}`, numeric: true })}</div>
        </div>
      );
    }

    if (field.kind === 'count') {
      const numbers = Array.from({ length: FIELD_MAX_COUNT + 1 }, (_, i) => i).slice(filtering ? 1 : 0);
      return (
        <Chips
          label={label}
          options={numbers.map((n) => ({ value: String(n), label: filtering ? `${n}+` : fieldValue(field, n, t) }))}
          selected={value === undefined ? [] : [String(value)]}
          onPress={(v) => set(field.key, v === String(value) ? undefined : filtering ? v : Number(v))}
        />
      );
    }

    const options = fieldOptions(field, values, catalog.data).map((o) => ({ value: o, label: fieldValue(field, o, t) }));
    if (field.catalog || options.length > MAX_CHIPS) {
      if (field.catalog && catalog.isError && !catalog.data) {
        return (
          <button type="button" onClick={() => { void catalog.refetch(); }} className="text-sm font-medium text-primary-600 hover:text-primary-700">
            {t('common.fields.loadFailed')} {t('mobile.common.retry')}
          </button>
        );
      }
      return (
        <select id={id} value={String(value ?? '')} onChange={(e) => set(field.key, e.target.value || undefined)} disabled={!!field.catalog && !catalog.data} className="input-field" aria-invalid={invalid === field.key || undefined}>
          <option value="">{t(filtering ? 'common.fields.any' : 'common.fields.choose')}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    }
    // Al filtrar se pueden marcar varias: «casa o apartamento».
    const selected = value === undefined ? [] : String(value).split(',');
    const toggle = (v: string) => {
      const next = selected.includes(v) ? selected.filter((s) => s !== v) : filtering ? [...selected, v] : [v];
      set(field.key, next.join(',') || undefined);
    };
    return <Chips label={label} options={options} selected={selected} onPress={toggle} />;
  };

  return (
    <>
      {visibleFields(fields, values, filtering).map((field) => {
        const id = `field-${field.key}`;
        return (
          <div key={field.key}>
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
              {fieldLabelWithUnit(field, t)}
              {!filtering && !field.required && <span className="ml-1 font-normal text-gray-500">({t('common.fields.optional')})</span>}
            </label>
            {control(field, id)}
            {invalid === field.key && <p className="mt-1 text-xs text-red-500">{t('common.fields.missing', { field: fieldLabelWithUnit(field, t) })}</p>}
          </div>
        );
      })}
    </>
  );
}

export function Chips({ label, options, selected, onPress }: { label: string; options: { value: string; label: string }[]; selected: string[]; onPress: (value: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onPress(o.value)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${active ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
