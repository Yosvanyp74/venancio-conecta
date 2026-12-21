import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { es, ptBR } from 'date-fns/locale';
import i18n from 'i18next';

const dateLocale = () => (i18n.language?.startsWith('es') ? es : ptBR);

export function formatDate(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy', { locale: dateLocale() });
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy HH:mm', { locale: dateLocale() });
}

export function formatRelativeDate(date: string): string {
  return formatDistanceToNow(parseISO(date), { addSuffix: true, locale: dateLocale() });
}

// Prisma serializa los Decimal como texto: acepta número o cadena.
export function formatPrice(amount: number | string, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(Number(amount));
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}
