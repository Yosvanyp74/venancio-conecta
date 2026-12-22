import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { es, ptBR } from 'date-fns/locale';
import i18n from 'i18next';

const dateLocale = () => (i18n.language?.startsWith('es') ? es : ptBR);

// Prisma serializa los Decimal como texto: acepta número o cadena.
export function formatPrice(price: number | string, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(Number(price));
}

// Prisma serializa los Decimal como texto: aceptamos número o cadena.
export function toNumber(value: number | string | null | undefined): number {
  return Number(value ?? 0);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '';
  return format(d, "d 'de' MMMM, yyyy", { locale: dateLocale() });
}

export function formatShortDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '';
  return format(d, 'dd/MM/yyyy');
}

/** «10/01/2027 – 14/01/2027», o un solo día si empieza y termina el mismo. */
export function formatDayRange(start: string, end: string): string {
  const [first, last] = [formatShortDate(start), formatShortDate(end)];
  return first === last ? first : `${first} – ${last}`;
}

export function formatRelativeDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '';
  return formatDistanceToNow(d, { addSuffix: true, locale: dateLocale() });
}

export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length) + '...';
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type SalaryJob = {
  type?: string;
  showSalary?: boolean;
  salaryMin?: number | string | null;
  salaryMax?: number | string | null;
  salaryCurrency?: string;
};

// Rango salarial legible, o cadena vacía si la vacante no lo publica.
export function formatSalary(job: SalaryJob, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const min = job.salaryMin ? Number(job.salaryMin) : 0;
  const max = job.salaryMax ? Number(job.salaryMax) : 0;
  if (job.showSalary === false || (!min && !max)) return '';
  if (job.type === 'DAILY') return t('web.jobs.perDay', { amount: formatPrice(min, job.salaryCurrency || 'BRL') });
  const money = (n: number) => formatPrice(n, job.salaryCurrency || 'BRL');
  if (min && max) return `${money(min)} - ${money(max)}`;
  if (min) return t('web.jobs.salaryFrom', { amount: money(min) });
  return t('web.jobs.salaryUpTo', { amount: money(max) });
}
