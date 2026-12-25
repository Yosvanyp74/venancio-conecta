// Datos propios de cada categoría (marca, habitaciones, talla…). Los define el servidor
// (`apps/backend/src/modules/listings/listing-fields.ts`) y las pantallas se dibujan con lo que devuelve.

export type VehicleKind = 'cars' | 'motorcycles' | 'trucks';
/** Marca → modelos. */
export type VehicleCatalog = Record<string, string[]>;

export interface ListingField {
  key: string;
  /** select: una opción · number: cifra · count: de 0 a 5 («5 o más») · text: libre. */
  kind: 'select' | 'number' | 'count' | 'text';
  options?: string[];
  /** Las opciones se enseñan tal cual; «OTHER» siempre se traduce. */
  literal?: boolean;
  /** Las opciones salen de `GET /listings/vehicles/:kind`: marcas o, con `dependsOn`, modelos. */
  catalog?: VehicleKind;
  dependsOn?: string;
  onlyFor?: { key: string; values: string[] };
  required?: boolean;
  min?: number;
  max?: number;
  unit?: 'km' | 'cc' | 'm2' | 'gb';
  card?: boolean;
}

export interface CategoryFields {
  fields: ListingField[];
  /** Tiene sentido «nuevo / usado». */
  condition: boolean;
  /** Tipo de anuncio que le corresponde siempre; null = se pregunta. */
  type: 'PRODUCT' | 'SERVICE' | 'VEHICLE' | 'PROPERTY' | null;
}

/** `GET /listings/fields`: por id de categoría, solo las que tienen algo propio. */
export type ListingFieldsMap = Record<string, CategoryFields>;

export type ListingAttributes = Record<string, string | number>;

/** Filtros de una lista de anuncios. En `attributes`, el valor va como en la dirección: `Fiat,Ford`, `2015-2020`, `2`. */
export interface ListingFilters {
  minPrice?: string;
  maxPrice?: string;
  condition?: string;
  attributes: Record<string, string>;
}

type T = (key: string, options?: Record<string, unknown>) => string;

export const FIELD_OTHER = 'OTHER';
export const FIELD_MAX_COUNT = 5;
export const NO_FIELDS: CategoryFields = { fields: [], condition: true, type: null };
export const NO_FILTERS: ListingFilters = { attributes: {} };
const UNITS = { km: 'km', cc: 'cc', m2: 'm²', gb: 'GB' };

export const fieldsOfCategory = (map: ListingFieldsMap | undefined, categoryId?: string | null): CategoryFields =>
  (categoryId && map?.[categoryId]) || NO_FIELDS;

/** Campos que tocan ahora: el modelo espera a la marca; las habitaciones, a que no sea un terreno. */
export function visibleFields(fields: ListingField[], values: Record<string, string | number | undefined>, filtering = false): ListingField[] {
  return fields.filter(({ dependsOn, onlyFor }) => {
    if (dependsOn && (!values[dependsOn] || values[dependsOn] === FIELD_OTHER)) return false;
    if (!onlyFor) return true;
    const current = values[onlyFor.key];
    if (current === undefined) return filtering;
    return String(current).split(',').some((v) => onlyFor.values.includes(v));
  });
}

/** Cambia un valor y quita los que dejan de tener sentido (el modelo, al cambiar de marca). */
export function withField<V extends string | number>(fields: ListingField[], values: Record<string, V>, key: string, value: V | undefined, filtering = false): Record<string, V> {
  const next = { ...values };
  if (value === undefined || value === '') delete next[key];
  else next[key] = value;
  for (const f of fields) if (f.dependsOn === key) delete next[f.key];
  const visible = new Set(visibleFields(fields, next, filtering).map((f) => f.key));
  for (const k of Object.keys(next)) if (!visible.has(k)) delete next[k];
  return next;
}

export function fieldOptions(field: ListingField, values: Record<string, string | number | undefined>, catalog?: VehicleCatalog): string[] {
  if (!field.catalog) return field.options ?? [];
  if (!field.dependsOn) return [...Object.keys(catalog ?? {}), FIELD_OTHER];
  const brands = String(values[field.dependsOn] ?? '').split(',');
  return [...brands.flatMap((b) => catalog?.[b] ?? []), FIELD_OTHER];
}

/** Primer obligatorio sin rellenar, o la primera cifra que no vale. */
export function invalidField(fields: ListingField[], values: ListingAttributes): ListingField | undefined {
  return visibleFields(fields, values).find((f) => {
    const value = values[f.key];
    if (value === undefined) return !!f.required;
    return f.kind === 'number' && (Number(value) < (f.min ?? 0) || Number(value) > (f.max ?? Infinity));
  });
}

export const fieldLabel = (field: ListingField, t: T) => t(`common.fields.labels.${field.key}`);

export function fieldLabelWithUnit(field: ListingField, t: T) {
  return field.unit && field.kind === 'number' ? `${fieldLabel(field, t)} (${UNITS[field.unit]})` : fieldLabel(field, t);
}

export function fieldValue(field: ListingField, value: string | number, t: T): string {
  if (field.kind === 'text') return String(value);
  if (field.kind === 'count') return Number(value) >= FIELD_MAX_COUNT ? `${FIELD_MAX_COUNT}+` : String(value);
  if (field.kind === 'number') return field.unit ? `${Number(value).toLocaleString('pt-BR')} ${UNITS[field.unit]}` : String(value);
  if (field.unit === 'gb') return Number(value) >= 1024 ? `${Number(value) / 1024} TB` : `${value} GB`;
  return field.literal && value !== FIELD_OTHER ? String(value) : t(`common.fields.options.${value}`);
}

/** Un filtro escrito para leerlo: «Año: 2015 – 2020», «Habitaciones: 2+». */
export function filterLabel(field: ListingField, value: string, t: T): string {
  const label = fieldLabel(field, t);
  if (field.kind === 'text') return `${label}: ${value}`;
  if (field.kind === 'count') return `${label}: ${value}+`;
  if (field.kind === 'select') return `${label}: ${value.split(',').map((v) => fieldValue(field, v, t)).join(', ')}`;
  const [min, max] = value.split('-');
  if (min && max) return `${label}: ${fieldValue(field, min, t)} – ${fieldValue(field, max, t)}`;
  return `${label}: ${t(min ? 'common.fields.from' : 'common.fields.to').toLowerCase()} ${fieldValue(field, min || max, t)}`;
}

const known = (fields: ListingField[], attributes: Record<string, unknown> | null | undefined) =>
  fields.flatMap((field) => {
    const value = attributes?.[field.key];
    return (typeof value === 'string' || typeof value === 'number') && value !== FIELD_OTHER ? [{ field, value }] : [];
  });

/** Ficha del anuncio, en el orden de la categoría. */
export const attributeRows = ({ fields }: CategoryFields, attributes: Record<string, unknown> | null | undefined, t: T) =>
  known(fields, attributes).map(({ field, value }) => ({ key: field.key, label: fieldLabel(field, t), value: fieldValue(field, value, t) }));

/** Resumen para la tarjeta: «2015 · 80.000 km». */
export const cardSummary = ({ fields }: CategoryFields, attributes: Record<string, unknown> | null | undefined, t: T) =>
  known(fields, attributes)
    .filter(({ field }) => field.card)
    .map(({ field, value }) => (field.kind === 'count' ? t(`common.fields.short.${field.key}`, { count: Number(value), value: fieldValue(field, value, t) }) : fieldValue(field, value, t)))
    .join(' · ');

/** Los filtros como parámetros de `GET /listings`. */
export function filterParams({ attributes, ...rest }: ListingFilters): Record<string, string> {
  const own = Object.fromEntries(Object.entries(attributes).map(([key, value]) => [`a.${key}`, value]));
  return Object.fromEntries(Object.entries({ ...rest, ...own }).filter((e): e is [string, string] => !!e[1]));
}

/** Al cambiar de categoría solo se conserva el precio. */
export const keepPrice = ({ minPrice, maxPrice }: ListingFilters): ListingFilters => ({ minPrice, maxPrice, attributes: {} });

export const countFilters = (filters: ListingFilters) =>
  Object.keys(filters.attributes).length + (filters.condition ? 1 : 0) + (filters.minPrice || filters.maxPrice ? 1 : 0);
