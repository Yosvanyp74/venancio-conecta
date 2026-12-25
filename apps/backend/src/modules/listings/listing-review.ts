import { ListingStatus } from '@prisma/client';

/** Lo que la moderación todavía no aprobó o rechazó: solo lo ven su dueño y el equipo. */
export const HIDDEN_STATUSES: ListingStatus[] = ['PENDING_APPROVAL', 'REJECTED'];

/** Aviso al dueño con la decisión. Sin motivo = aprobado. */
export function reviewNotice(title: string, lang: string | null | undefined, reason?: string) {
  if (lang === 'es') {
    return reason
      ? { title: 'No aprobamos tu anuncio', message: `«${title}». Motivo: ${reason}\nCorrígelo y lo revisamos otra vez.` }
      : { title: 'Tu anuncio ya está publicado', message: `Aprobamos «${title}».` };
  }
  return reason
    ? { title: 'Seu anúncio não foi aprovado', message: `"${title}". Motivo: ${reason}\nCorrija e vamos analisar de novo.` }
    : { title: 'Seu anúncio já está publicado', message: `"${title}" foi aprovado.` };
}
