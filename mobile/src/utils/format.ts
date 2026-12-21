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
