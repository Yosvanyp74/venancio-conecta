import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { es, ptBR } from 'date-fns/locale';
import i18n from 'i18next';

const dateLocale = () => (i18n.language?.startsWith('es') ? es : ptBR);

// Prisma serializa los Decimal como texto: aceptamos número o cadena.
export function toNumber(value: number | string | null | undefined): number {
  return Number(value ?? 0);
}

export function formatPrice(amount: number | string | null | undefined): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(toNumber(amount));
}

export function formatDate(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy', { locale: dateLocale() });
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy HH:mm', { locale: dateLocale() });
}

export function formatTime(date: string): string {
  return format(parseISO(date), 'HH:mm', { locale: dateLocale() });
}

export function formatRelative(date: string): string {
  return formatDistanceToNow(parseISO(date), { addSuffix: true, locale: dateLocale() });
}
