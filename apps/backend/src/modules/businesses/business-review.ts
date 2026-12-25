/** Aviso al dueño con la decisión sobre su negocio. Sin motivo = aprobado. */
export function businessReviewNotice(name: string, lang: string | null | undefined, reason?: string) {
  if (lang === 'es') {
    return reason
      ? { title: 'No aprobamos tu negocio', message: `«${name}». Motivo: ${reason}\nCorrígelo y lo revisamos otra vez.` }
      : { title: 'Tu negocio ya está aprobado', message: `Aprobamos «${name}». Ya puedes activar los pedidos.` };
  }
  return reason
    ? { title: 'Seu negócio não foi aprovado', message: `"${name}". Motivo: ${reason}\nCorrija e vamos analisar de novo.` }
    : { title: 'Seu negócio já está aprovado', message: `"${name}" foi aprovado. Você já pode ativar os pedidos.` };
}
