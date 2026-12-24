import { SubscriptionPlan } from '@prisma/client';

type Lang = string | null | undefined;
type Text = { title: string; message: string };

const NAMES: Record<SubscriptionPlan, [es: string, pt: string]> = {
  FREE: ['Gratis', 'Grátis'],
  BASIC: ['Básico', 'Básico'],
  PREMIUM: ['Profesional', 'Profissional'],
  ENTERPRISE: ['Marketplace', 'Marketplace'],
};
export const planName = (plan: SubscriptionPlan, lang: Lang) => NAMES[plan][lang === 'es' ? 0 : 1];

const day = (date: Date, tz: string) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);

export function limitMessage(kind: 'products' | 'coupons' | 'orders', max: number | null, plan: SubscriptionPlan, lang: Lang): string {
  const name = planName(plan, lang);
  if (lang === 'es') {
    if (kind === 'orders') return `El plan ${name} no incluye pedidos en línea.`;
    return `El plan ${name} permite ${max} ${kind === 'products' ? 'productos a la venta' : 'cupones activos'}. Desactiva alguno o cambia de plan.`;
  }
  if (kind === 'orders') return `O plano ${name} não inclui pedidos online.`;
  return `O plano ${name} permite ${max} ${kind === 'products' ? 'produtos à venda' : 'cupons ativos'}. Desative algum ou mude de plano.`;
}

/** Fallos al guardar en el panel de administración. */
export const adminErrors = {
  badCnpj: (lang: Lang) => (lang === 'es' ? 'El CNPJ no es válido' : 'O CNPJ não é válido'),
  needsCompany: (lang: Lang) =>
    lang === 'es'
      ? 'Para cobrar hacen falta los datos de la empresa: razón social, CNPJ, dirección y correo'
      : 'Para cobrar são necessários os dados da empresa: razão social, CNPJ, endereço e e-mail',
  unknownEmails: (emails: string[], lang: Lang) =>
    lang === 'es' ? `No hay ninguna cuenta con este correo: ${emails.join(', ')}` : `Não há nenhuma conta com este e-mail: ${emails.join(', ')}`,
  liveSubscriptions: (count: number, lang: Lang) =>
    lang === 'es'
      ? `Hay ${count} renovación(es) automática(s) en curso que seguirían cobrando. Cancélalas antes en «Pagos»`
      : `Há ${count} renovação(ões) automática(s) em andamento que continuariam cobrando. Cancele antes em "Pagamentos"`,
  pastDate: (lang: Lang) => (lang === 'es' ? 'La fecha del plan ya pasó' : 'A data do plano já passou'),
};

export const planNotices = {
  grace: (business: string, until: Date, tz: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Llegan los planes para negocios', message: `Para ${business} no cambia nada hasta el ${day(until, tz)}. Mira tu plan en «Mi negocio».` }
      : { title: 'Chegaram os planos para negócios', message: `Para ${business} nada muda até ${day(until, tz)}. Veja seu plano em "Meu negócio".` },
  assigned: (business: string, plan: SubscriptionPlan, until: Date | null, tz: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: `Plan ${planName(plan, lang)}`, message: `${business} tiene ahora el plan ${planName(plan, lang)}${until ? ` hasta el ${day(until, tz)}` : ''}.` }
      : { title: `Plano ${planName(plan, lang)}`, message: `${business} agora tem o plano ${planName(plan, lang)}${until ? ` até ${day(until, tz)}` : ''}.` },
  expiring: (business: string, plan: SubscriptionPlan, until: Date, tz: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Tu plan está por vencer', message: `El plan ${planName(plan, lang)} de ${business} vence el ${day(until, tz)}. Después pasa al plan gratuito; no se borra nada.` }
      : { title: 'Seu plano está para vencer', message: `O plano ${planName(plan, lang)} de ${business} vence em ${day(until, tz)}. Depois passa para o plano grátis; nada é apagado.` },
  ordersOff: (business: string, lang: Lang): Text =>
    lang === 'es'
      ? { title: 'Pedidos en línea desactivados', message: `El plan actual de ${business} no incluye pedidos en línea. Los pedidos ya recibidos siguen su curso.` }
      : { title: 'Pedidos online desativados', message: `O plano atual de ${business} não inclui pedidos online. Os pedidos já recebidos seguem normalmente.` },
};

export const highlightErrors = {
  oneTarget: (lang: Lang) => (lang === 'es' ? 'Indica un anuncio o un empleo' : 'Informe um anúncio ou uma vaga'),
  notActive: (lang: Lang) => (lang === 'es' ? 'Solo se puede destacar algo que esté publicado' : 'Só é possível destacar algo que esteja publicado'),
};

export const bannerErrors = {
  badDates: (lang: Lang) => (lang === 'es' ? 'El último día no puede ser anterior al primero' : 'O último dia não pode ser anterior ao primeiro'),
};

export function highlightNotice(kind: 'listing' | 'job', title: string, until: Date, tz: string, lang: Lang): Text {
  if (lang === 'es') {
    return { title: kind === 'listing' ? 'Tu anuncio está destacado' : 'Tu empleo está destacado', message: `«${title}» sale entre los primeros hasta el ${day(until, tz)}.` };
  }
  return { title: kind === 'listing' ? 'Seu anúncio está em destaque' : 'Sua vaga está em destaque', message: `"${title}" aparece entre os primeiros até ${day(until, tz)}.` };
}
