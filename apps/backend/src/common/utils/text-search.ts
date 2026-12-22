import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';

const ACCENTED = 'áàâãäéèêëíìîïóòôõöúùûüçñ';
const PLAIN = 'aaaaaeeeeiiiiooooouuuucn';
const FROM = ACCENTED + ACCENTED.toUpperCase();
const TO = PLAIN + PLAIN;

/** De sobra para una ciudad, y lejos del límite de parámetros de Postgres. */
const MAX_RESULTS = 5000;
const MAX_WORDS = 8;

/** Qué columnas se miran en cada tabla. */
const COLUMNS = {
  listings: ['title', 'description'],
  jobs: ['title', 'description'],
  events: ['title', 'description'],
  coupons: ['title', 'code'],
  products: ['name', 'description'],
  businesses: ['name', 'description'],
} as const;

/** Minúsculas y sin acentos: «Farmácia» → «farmacia». */
export const foldText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Patrones LIKE, uno por palabra; `%` y `_` se buscan tal cual. */
export const likePatterns = (text: string) =>
  foldText(text)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_WORDS)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);

/** Todas las palabras aparecen en las columnas de la tabla, sin distinguir acentos ni mayúsculas. */
function matches(table: keyof typeof COLUMNS, text: string): Prisma.Sql {
  const patterns = likePatterns(text);
  if (patterns.length === 0) return Prisma.sql`TRUE`;
  // Nombres fijos de este archivo: nunca llega aquí texto del usuario.
  const columns = Prisma.raw(COLUMNS[table].map((c) => `"${table}"."${c}"`).join(', '));
  const folded = Prisma.sql`lower(translate(concat_ws(' ', ${columns}), ${FROM}, ${TO}))`;
  return Prisma.join(patterns.map((p) => Prisma.sql`${folded} LIKE ${p}`), ' AND ');
}

/** Filtro de Prisma (`where.id`) con lo que coincide con el texto buscado. */
export async function textSearch(prisma: PrismaService, table: Exclude<keyof typeof COLUMNS, 'businesses'>, text: string) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM ${Prisma.raw(`"${table}"`)} WHERE ${matches(table, text)}
    ORDER BY "createdAt" DESC LIMIT ${MAX_RESULTS}`;
  return { in: rows.map((r) => r.id) };
}

/** Como `textSearch`, pero un negocio también se encuentra por cualquiera de sus productos a la venta. */
export async function businessTextSearch(prisma: PrismaService, text: string) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "businesses" WHERE ${matches('businesses', text)}
    UNION
    SELECT "businessId" FROM "products" WHERE "isActive" AND "deletedAt" IS NULL AND ${matches('products', text)}
    LIMIT ${MAX_RESULTS}`;
  return { in: rows.map((r) => r.id) };
}
