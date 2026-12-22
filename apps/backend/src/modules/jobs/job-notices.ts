type Lang = 'pt' | 'es';

const lang = (language?: string | null): Lang => (language === 'es' ? 'es' : 'pt');

/** Aviso a quien publicó el trabajo: alguien quiere ir. */
export function interestNotice(jobTitle: string, name: string, language?: string | null) {
  return lang(language) === 'es'
    ? { title: 'Alguien quiere trabajar contigo', message: `${name} está interesado en «${jobTitle}».` }
    : { title: 'Alguém quer trabalhar com você', message: `${name} tem interesse em "${jobTitle}".` };
}

/** Aviso al interesado cuando lo aceptan o no. Los demás estados no se avisan. */
export function answerNotice(status: string, jobTitle: string, language?: string | null) {
  const texts = {
    es: {
      ACCEPTED: { title: '¡Te aceptaron!', message: `Cuentan contigo para «${jobTitle}». Acuerda los detalles por el chat.` },
      REJECTED: { title: 'Respuesta a tu interés', message: `Esta vez no pudo ser: «${jobTitle}».` },
    },
    pt: {
      ACCEPTED: { title: 'Você foi aceito!', message: `Contam com você para "${jobTitle}". Combine os detalhes pelo chat.` },
      REJECTED: { title: 'Resposta ao seu interesse', message: `Desta vez não deu certo: "${jobTitle}".` },
    },
  };
  return (texts[lang(language)] as Record<string, { title: string; message: string }>)[status];
}
