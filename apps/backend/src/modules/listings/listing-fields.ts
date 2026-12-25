import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { VEHICLES, VehicleKind } from './vehicle-catalog';

/**
 * Datos propios de cada categoría: lo que se pide al publicar, por lo que se filtra y lo que sale en la ficha.
 * Es la única definición: las pantallas la reciben de `GET /listings/fields` y se dibujan solas.
 * Un campo o una opción nueva se añade aquí, y su texto en `common.fields` de `packages/i18n`.
 */
export interface ListingField {
  key: string;
  /** select: una opción · number: cifra, se filtra por mínimo y máximo · count: de 0 a 5 («5 o más»), se filtra por mínimo · text: libre. */
  kind: 'select' | 'number' | 'count' | 'text';
  options?: string[];
  /** Las opciones se enseñan tal cual (marcas, tallas); «OTHER» siempre se traduce. */
  literal?: boolean;
  /** Las opciones salen de la lista de vehículos (`GET /listings/vehicles/:kind`): las marcas o, con `dependsOn`, los modelos de esa marca. */
  catalog?: VehicleKind;
  dependsOn?: string;
  /** Solo tiene sentido con estos valores de otro campo. */
  onlyFor?: { key: string; values: string[] };
  required?: boolean;
  min?: number;
  max?: number;
  unit?: 'km' | 'cc' | 'm2' | 'gb';
  /** También se ve en la tarjeta del anuncio. */
  card?: boolean;
}

export interface CategoryFields {
  fields: ListingField[];
  /** Tiene sentido «nuevo / usado». */
  condition: boolean;
  /** Tipo de anuncio que le corresponde siempre: no se pregunta. */
  type: 'PRODUCT' | 'SERVICE' | 'VEHICLE' | 'PROPERTY' | null;
}

export const OTHER = 'OTHER';
const MAX_COUNT = 5;
const MAX_TEXT = 60;
const PREFIX = 'a.';

const year: ListingField = { key: 'year', kind: 'number', min: 1920, max: new Date().getFullYear() + 1, required: true, card: true };
const mileage: ListingField = { key: 'mileage', kind: 'number', min: 0, max: 5_000_000, unit: 'km', card: true };
const fuel: ListingField = { key: 'fuel', kind: 'select', options: ['FLEX', 'GASOLINE', 'ETHANOL', 'DIESEL', 'HYBRID', 'ELECTRIC', 'GAS'] };
const gearbox: ListingField = { key: 'gearbox', kind: 'select', options: ['MANUAL', 'AUTOMATIC'] };
const color: ListingField = {
  key: 'color', kind: 'select',
  options: ['WHITE', 'BLACK', 'SILVER', 'GRAY', 'RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'BROWN', 'BEIGE', OTHER],
};
const brandAndModel = (catalog: VehicleKind): ListingField[] => [
  { key: 'brand', kind: 'select', catalog, literal: true, required: true },
  { key: 'model', kind: 'select', catalog, dependsOn: 'brand', literal: true, required: true },
];
const brandOf = (options: string[], required = false): ListingField => ({ key: 'brand', kind: 'select', literal: true, options: [...options, OTHER], required });
const homes = (...values: string[]) => ({ key: 'propertyType', values });

const DEFAULTS: CategoryFields = { fields: [], condition: true, type: null };

const BY_SLUG: Record<string, Partial<CategoryFields>> = {
  vehiculos: { type: 'VEHICLE', fields: [{ ...year, required: false }, mileage] },
  autos: { type: 'VEHICLE', fields: [...brandAndModel('cars'), year, mileage, fuel, gearbox, color] },
  camiones: { type: 'VEHICLE', fields: [...brandAndModel('trucks'), year, mileage, fuel, gearbox, color] },
  motos: {
    type: 'VEHICLE',
    fields: [...brandAndModel('motorcycles'), year, mileage, { key: 'engine', kind: 'number', min: 20, max: 3000, unit: 'cc' }, color],
  },
  'repuestos-vehiculos': { type: 'PRODUCT', fields: [{ key: 'vehicle', kind: 'select', options: ['CAR', 'MOTORCYCLE', 'TRUCK', OTHER] }] },
  inmuebles: {
    type: 'PROPERTY',
    condition: false,
    fields: [
      { key: 'operation', kind: 'select', options: ['SALE', 'RENT'], required: true, card: true },
      { key: 'propertyType', kind: 'select', options: ['HOUSE', 'APARTMENT', 'LAND', 'RURAL', 'COMMERCIAL', 'ROOM'], required: true },
      { key: 'bedrooms', kind: 'count', onlyFor: homes('HOUSE', 'APARTMENT', 'RURAL'), card: true },
      { key: 'bathrooms', kind: 'count', onlyFor: homes('HOUSE', 'APARTMENT', 'RURAL', 'COMMERCIAL') },
      { key: 'parking', kind: 'count', onlyFor: homes('HOUSE', 'APARTMENT', 'RURAL', 'COMMERCIAL') },
      { key: 'area', kind: 'number', min: 1, max: 100_000_000, unit: 'm2', card: true },
    ],
  },
  celulares: {
    fields: [
      brandOf(['Apple', 'Samsung', 'Motorola', 'Xiaomi', 'Realme', 'Asus', 'LG', 'Nokia'], true),
      { key: 'model', kind: 'text' },
      { key: 'storage', kind: 'select', options: ['16', '32', '64', '128', '256', '512', '1024'], literal: true, unit: 'gb', card: true },
    ],
  },
  computadoras: {
    fields: [
      { key: 'device', kind: 'select', options: ['NOTEBOOK', 'DESKTOP', 'TABLET', 'MONITOR', 'PRINTER', 'PARTS', OTHER] },
      brandOf(['Acer', 'Apple', 'Asus', 'Dell', 'HP', 'Lenovo', 'LG', 'Positivo', 'Samsung', 'Epson']),
    ],
  },
  'consolas-videojuegos': {
    fields: [
      { key: 'device', kind: 'select', options: ['CONSOLE', 'GAME', 'ACCESSORY'] },
      brandOf(['PlayStation', 'Xbox', 'Nintendo']),
    ],
  },
  'ropa-accesorios': {
    fields: [
      { key: 'audience', kind: 'select', options: ['WOMEN', 'MEN', 'UNISEX', 'GIRLS', 'BOYS', 'BABY'] },
      { key: 'clothing', kind: 'select', options: ['CLOTHES', 'SHOES', 'BAGS', 'JEWELRY', OTHER] },
      {
        key: 'size', kind: 'select', literal: true, card: true, onlyFor: { key: 'clothing', values: ['CLOTHES'] },
        options: ['PP', 'P', 'M', 'G', 'GG', 'XGG', ...range(1, 16), ...range(34, 60, 2)],
      },
      { key: 'shoeSize', kind: 'select', literal: true, card: true, onlyFor: { key: 'clothing', values: ['SHOES'] }, options: range(16, 48) },
    ],
  },
  mascotas: {
    condition: false,
    fields: [
      { key: 'animal', kind: 'select', options: ['DOG', 'CAT', 'BIRD', 'FISH', 'HORSE', OTHER] },
      { key: 'animalSize', kind: 'select', options: ['SMALL', 'MEDIUM', 'LARGE'], onlyFor: { key: 'animal', values: ['DOG'] } },
    ],
  },
  servicios: { type: 'SERVICE', condition: false },
};

function range(from: number, to: number, step = 1) {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => String(from + i * step));
}

type CategoryNode = { id: string; slug: string; parentId: string | null };

/** Lo de la categoría o, si no tiene nada propio, lo de la que la contiene. */
export function fieldsOf(category: CategoryNode | undefined, all: CategoryNode[]): CategoryFields {
  for (let c = category, depth = 0; c && depth < 5; depth++) {
    if (BY_SLUG[c.slug]) return { ...DEFAULTS, ...BY_SLUG[c.slug] };
    const { parentId } = c;
    c = all.find((other) => other.id === parentId);
  }
  return DEFAULTS;
}

/** `{ [categoryId]: … }`, solo las que tienen algo propio. */
export function fieldsByCategory(all: CategoryNode[]): Record<string, CategoryFields> {
  return Object.fromEntries(all.map((c) => [c.id, fieldsOf(c, all)] as const).filter(([, f]) => f !== DEFAULTS));
}

export type Attributes = Record<string, string | number>;

function optionsOf(field: ListingField, values: Record<string, unknown>): string[] {
  if (!field.catalog) return field.options ?? [];
  const catalog = VEHICLES[field.catalog];
  if (!field.dependsOn) return [...Object.keys(catalog), OTHER];
  const brand = values[field.dependsOn];
  const models = typeof brand === 'string' && Object.prototype.hasOwnProperty.call(catalog, brand) ? catalog[brand] : [];
  return [...models, OTHER];
}

function cleanValue(field: ListingField, value: unknown, values: Attributes): string | number | null {
  if (field.kind === 'select') return typeof value === 'string' && optionsOf(field, values).includes(value) ? value : null;
  if (field.kind === 'text') return typeof value === 'string' && value.trim() && value.trim().length <= MAX_TEXT ? value.trim() : null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const n = Math.round(value);
  if (field.kind === 'count') return n >= 0 ? Math.min(n, MAX_COUNT) : null;
  return n >= (field.min ?? 0) && n <= (field.max ?? Number.MAX_SAFE_INTEGER) ? n : null;
}

const applies = (field: ListingField, values: Record<string, unknown>) => !field.onlyFor || field.onlyFor.values.includes(String(values[field.onlyFor.key]));

/** Deja solo lo que es de la categoría. Con `strict`, un valor que no vale o un obligatorio que falta es un error; sin él, se descarta. */
export function cleanAttributes({ fields }: CategoryFields, input: Record<string, unknown> | null | undefined, strict = true): Attributes {
  const result: Attributes = {};
  for (const field of fields) {
    if (!applies(field, result)) continue;
    const given = input?.[field.key];
    if (given === undefined || given === null || (typeof given === 'string' && !given.trim())) {
      // De una marca que no está en la lista no se puede pedir el modelo.
      const unknownParent = !!field.dependsOn && result[field.dependsOn] === OTHER;
      if (strict && field.required && !unknownParent) throw new BadRequestException(`Falta un dato: ${field.key}`);
      continue;
    }
    const value = cleanValue(field, given, result);
    if (value !== null) result[field.key] = value;
    else if (strict) throw new BadRequestException(`Dato no válido: ${field.key}`);
  }
  return result;
}

/** Los filtros `a.<campo>` de la dirección: `a.brand=Fiat,Ford`, `a.year=2015-2020` (o `2015-`, `-2020`), `a.bedrooms=2` (al menos), `a.model=iphone`. */
export function attributeFilters({ fields }: CategoryFields, query: Record<string, unknown> | undefined): Prisma.ListingWhereInput[] {
  const where: Prisma.ListingWhereInput[] = [];
  for (const field of fields) {
    const raw = query?.[PREFIX + field.key];
    if (typeof raw !== 'string' || !raw.trim() || raw.length > 1000) continue;
    const path = [field.key];
    if (field.kind === 'select') {
      where.push({ OR: raw.split(',').slice(0, 50).map((equals) => ({ attributes: { path, equals } })) });
    } else if (field.kind === 'text') {
      where.push({ attributes: { path, string_contains: raw.trim(), mode: 'insensitive' } });
    } else {
      const [, min, max] = /^(\d{0,12})(?:-(\d{0,12}))?$/.exec(raw) ?? [];
      if (min) where.push({ attributes: { path, gte: Number(min) } });
      if (max && field.kind === 'number') where.push({ attributes: { path, lte: Number(max) } });
    }
  }
  return where;
}
