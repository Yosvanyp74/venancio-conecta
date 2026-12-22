export type EventChange = 'cancelled' | 'reactivated' | 'updated';

interface EventInfo {
  title: string;
  startDate: Date;
  location: string;
  timezone: string;
}

/** Texto del aviso que reciben quienes iban a asistir. La hora va en la zona del evento. */
export function eventNotice(change: EventChange, event: EventInfo, lang: 'pt' | 'es') {
  const when = new Intl.DateTimeFormat(lang === 'es' ? 'es' : 'pt-BR', {
    timeZone: event.timezone,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(event.startDate);
  const place = `${when} · ${event.location}`;
  const texts = {
    es: {
      cancelled: { title: 'Evento cancelado', message: `«${event.title}» fue cancelado.` },
      reactivated: { title: 'El evento sigue en pie', message: `«${event.title}» se realizará: ${place}` },
      updated: { title: 'Cambios en un evento', message: `«${event.title}» ahora es: ${place}` },
    },
    pt: {
      cancelled: { title: 'Evento cancelado', message: `"${event.title}" foi cancelado.` },
      reactivated: { title: 'O evento está confirmado', message: `"${event.title}" vai acontecer: ${place}` },
      updated: { title: 'Mudanças em um evento', message: `"${event.title}" agora é: ${place}` },
    },
  };
  return texts[lang][change];
}
