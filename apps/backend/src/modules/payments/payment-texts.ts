import type { SubscriptionPlan } from '@prisma/client';
import { planName } from '../monetization/plan-texts';

type Lang = string | null | undefined;
type Text = { title: string; message: string };
const pick = (lang: Lang, es: string, pt: string) => (lang === 'es' ? es : pt);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const day = (date: Date, tz: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);

/** Lo que se ve en la página de pago y en el historial. */
export const paymentTitles = {
  highlight: (title: string, days: number, lang: Lang) =>
    pick(lang, `Destacar «${title}» ${plural(days, 'día', 'días')}`, `Destacar "${title}" por ${plural(days, 'dia', 'dias')}`),
  banner: (title: string, weeks: number, lang: Lang) =>
    pick(lang, `Banner «${title}» ${plural(weeks, 'semana', 'semanas')}`, `Banner "${title}" por ${plural(weeks, 'semana', 'semanas')}`),
  plan: (plan: SubscriptionPlan, business: string, lang: Lang) =>
    pick(lang, `Plan ${planName(plan, lang)} de ${business}, 1 mes`, `Plano ${planName(plan, lang)} de ${business}, 1 mês`),
};

export const paymentErrors = {
  off: (lang: Lang) => pick(lang, 'El pago en línea no está disponible ahora', 'O pagamento online não está disponível agora'),
  notYours: (lang: Lang) => pick(lang, 'Solo puedes pagar por algo tuyo', 'Você só pode pagar por algo seu'),
  notActive: (lang: Lang) => pick(lang, 'Solo se puede destacar algo que esté publicado', 'Só é possível destacar algo que esteja publicado'),
  noPrice: (lang: Lang) => pick(lang, 'Esa opción ya no se ofrece. Recarga la página', 'Essa opção não é mais oferecida. Recarregue a página'),
  pastDate: (lang: Lang) => pick(lang, 'El primer día no puede haber pasado', 'O primeiro dia não pode ter passado'),
  farDate: (lang: Lang) => pick(lang, 'El primer día no puede estar a más de 90 días', 'O primeiro dia não pode estar a mais de 90 dias'),
  courtesy: (lang: Lang) => pick(lang, 'Tienes un plan sin fecha de fin: no hace falta pagar', 'Você tem um plano sem data de término: não é preciso pagar'),
  subscribed: (lang: Lang) =>
    pick(lang, 'Ya tienes la renovación automática. Cancélala antes de contratar otra cosa', 'Você já tem a renovação automática. Cancele antes de contratar outra coisa'),
  noSubscription: (lang: Lang) => pick(lang, 'No hay ninguna renovación automática que cancelar', 'Não há renovação automática para cancelar'),
  gateway: (lang: Lang) => pick(lang, 'Mercado Pago no respondió. Inténtalo de nuevo en unos minutos', 'O Mercado Pago não respondeu. Tente de novo em alguns minutos'),
  expired: (lang: Lang) => pick(lang, 'Este pago venció. Vuelve a contratarlo', 'Este pagamento venceu. Contrate de novo'),
  inReview: (lang: Lang) => pick(lang, 'Tu pago anterior aún se está revisando', 'Seu pagamento anterior ainda está em análise'),
  tooMany: (lang: Lang) => pick(lang, 'Demasiados intentos. Vuelve a contratarlo más tarde', 'Muitas tentativas. Contrate de novo mais tarde'),
  card: (lang: Lang) => pick(lang, 'No se pudo usar esa tarjeta. Revisa los datos o prueba con Pix', 'Não foi possível usar esse cartão. Confira os dados ou tente com Pix'),
  notRefundable: (lang: Lang) => pick(lang, 'Este pago no se puede devolver', 'Este pagamento não pode ser devolvido'),
  reviewed: (lang: Lang) => pick(lang, 'Este banner ya se revisó', 'Este banner já foi analisado'),
};

export const paymentNotices = {
  bannerReceived: (title: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Pago recibido', message: `Vamos a revisar tu banner «${title}». Te avisamos cuando salga.` }
      : { title: 'Pagamento recebido', message: `Vamos analisar seu banner "${title}". Avisaremos quando for publicado.` },
  bannerToReview: (title: string, business: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Banner por aprobar', message: `${business} pagó el banner «${title}». Revísalo en «Publicidad» del panel.` }
      : { title: 'Banner para aprovar', message: `${business} pagou o banner "${title}". Analise em "Publicidade" no painel.` },
  bannerApproved: (title: string, from: Date, until: Date, tz: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Tu banner está aprobado', message: `«${title}» sale del ${day(from, tz)} al ${day(until, tz)}.` }
      : { title: 'Seu banner foi aprovado', message: `"${title}" aparece de ${day(from, tz)} a ${day(until, tz)}.` },
  bannerRejected: (title: string, reason: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Tu banner no se aprobó', message: `«${title}»: ${reason}. Te devolvimos el pago.` }
      : { title: 'Seu banner não foi aprovado', message: `"${title}": ${reason}. Devolvemos o pagamento.` },
  refunded: (description: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Pago devuelto', message: `${description}. El dinero vuelve al medio con el que pagaste.` }
      : { title: 'Pagamento devolvido', message: `${description}. O dinheiro volta para o meio de pagamento usado.` },
  renewalStopped: (business: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Tu plan ya no se renueva solo', message: `La renovación automática de ${business} se detuvo en Mercado Pago. Tu plan sigue hasta su fecha de fin.` }
      : { title: 'Seu plano não se renova mais sozinho', message: `A renovação automática de ${business} foi interrompida no Mercado Pago. Seu plano continua até a data de término.` },
};
