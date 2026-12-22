/** Días que un anuncio sigue visible desde que se publica o se renueva. */
export const LISTING_DAYS = 30;
/** Con cuántos días de antelación se avisa. */
export const NOTICE_DAYS = 3;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Datos que dejan un anuncio vigente otra vez, con el aviso pendiente. */
export const freshExpiry = () => ({ expiresAt: new Date(Date.now() + LISTING_DAYS * DAY_MS), expiryNoticeAt: null });

export function expiryNotice(title: string, lang: string | null | undefined) {
  return lang === 'es'
    ? { title: 'Tu anuncio está por caducar', message: `«${title}» dejará de verse en ${NOTICE_DAYS} días. Renuévalo con un toque.` }
    : { title: 'Seu anúncio está para expirar', message: `"${title}" deixará de aparecer em ${NOTICE_DAYS} dias. Renove com um toque.` };
}
