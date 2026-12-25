import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { getDateLocale } from '@/utils/dateLocale';

export function formatDate(dateString: string): string {
  const date = parseISO(dateString);
  if (!isValid(date)) return '';
  return format(date, 'dd MMM yyyy', { locale: getDateLocale() });
}

export function formatDateTime(dateString: string): string {
  const date = parseISO(dateString);
  if (!isValid(date)) return '';
  return format(date, 'dd MMM yyyy HH:mm', { locale: getDateLocale() });
}

/** Un día o un intervalo: «10 ene» o «10 ene – 14 ene». */
export function formatDayRange(start: string, end?: string | null): string {
  const day = (s: string) => {
    const date = parseISO(s);
    return isValid(date) ? format(date, 'd MMM', { locale: getDateLocale() }) : '';
  };
  const first = day(start);
  const last = end ? day(end) : first;
  return first === last ? first : `${first} – ${last}`;
}

/** Día y hora sin el año: «mar 23 dic, 08:00». */
export function formatDayTime(dateString: string): string {
  const date = parseISO(dateString);
  return isValid(date) ? format(date, 'EEE d MMM, HH:mm', { locale: getDateLocale() }) : '';
}

/** Fecha local como AAAA-MM-DD, para la API. */
export function toDayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatRelativeDate(dateString: string): string {
  const date = parseISO(dateString);
  if (!isValid(date)) return '';
  return formatDistanceToNow(date, { addSuffix: true, locale: getDateLocale() });
}

// Prisma serializa los Decimal como texto: acepta número o cadena.
export function formatPrice(price: number | string, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(Number(price));
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '...';
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function fullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Precio escrito a mano: «1500», «1500,50», «1.500,50», «80.000». `undefined` si está vacío; NaN si no se entiende. */
export function parsePrice(text: string): number | undefined {
  const clean = text.trim();
  if (!clean) return undefined;
  if (clean.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(clean)) return Number(clean.replace(/\./g, '').replace(',', '.'));
  return Number(clean);
}
