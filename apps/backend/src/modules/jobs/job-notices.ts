type Lang = 'pt' | 'es';

const lang = (language?: string | null): Lang => (language === 'es' ? 'es' : 'pt');

/** Aviso a quien publicó el trabajo: alguien quiere ir. */
export function interestNotice(jobTitle: string, name: string, language?: string | null) {
  return lang(language) === 'es'
    ? { title: 'Alguien quiere trabajar contigo', message: `${name} está interesado en «${jobTitle}».` }
    : { title: 'Alguém quer trabalhar com você', message: `${name} tem interesse em "${jobTitle}".` };
}

/** Aviso al dueño del negocio: hay una candidatura nueva. */
export function applicationNotice(jobTitle: string, name: string, language?: string | null) {
  return lang(language) === 'es'
    ? { title: 'Nueva postulación', message: `${name} se postuló a «${jobTitle}».` }
    : { title: 'Nova candidatura', message: `${name} se candidatou a "${jobTitle}".` };
}

/** Respuesta del negocio a una candidatura. Los demás estados no se avisan. */
export function businessAnswerNotice(status: string, jobTitle: string, business: string, language?: string | null) {
  const texts = {
    es: {
      INTERVIEW: { title: 'Quieren entrevistarte', message: `${business} quiere hablar contigo sobre «${jobTitle}». Se pondrán en contacto.` },
      ACCEPTED: { title: '¡Te seleccionaron!', message: `${business} aceptó tu postulación a «${jobTitle}». Se pondrán en contacto.` },
      REJECTED: { title: 'Respuesta a tu postulación', message: `${business} siguió con otra persona para «${jobTitle}».` },
    },
    pt: {
      INTERVIEW: { title: 'Querem entrevistar você', message: `${business} quer conversar com você sobre "${jobTitle}". Entrarão em contato.` },
      ACCEPTED: { title: 'Você foi selecionado!', message: `${business} aceitou sua candidatura a "${jobTitle}". Entrarão em contato.` },
      REJECTED: { title: 'Resposta à sua candidatura', message: `${business} seguiu com outra pessoa para "${jobTitle}".` },
    },
  };
  return (texts[lang(language)] as Record<string, { title: string; message: string }>)[status];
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
