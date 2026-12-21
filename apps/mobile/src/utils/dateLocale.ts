import { es, ptBR } from 'date-fns/locale';
import i18n from '@/utils/i18n';

// Locale de date-fns según el idioma activo de la app.
export function getDateLocale() {
  return i18n.language?.startsWith('es') ? es : ptBR;
}
