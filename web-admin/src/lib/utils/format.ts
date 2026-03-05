import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export function formatDate(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy', { locale: es });
}

export function formatDateTime(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy HH:mm', { locale: es });
}

export function formatRelativeDate(date: string): string {
  return formatDistanceToNow(parseISO(date), { addSuffix: true, locale: es });
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(amount);
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}
