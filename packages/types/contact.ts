/** Enlace de WhatsApp. Un número escrito sin el 55 abriría el chat de otro país. */
export function whatsappUrl(phone: string | null | undefined): string | null {
  let digits = (phone ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length < 8) return null;
  if (!phone!.trim().startsWith('+') && (digits.length === 10 || digits.length === 11)) digits = `55${digits}`;
  return `https://wa.me/${digits}`;
}

/** Mapa por dirección: las coordenadas guardadas pueden ser las del centro de la ciudad. */
export const mapUrl = (...parts: (string | null | undefined)[]) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.filter(Boolean).join(', '))}`;

/** Lo que la gente escribe («www.loja.com», «@loja») como enlace que se puede abrir. */
export function externalUrl(value: string, site?: 'instagram' | 'facebook'): string {
  const text = value.trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (site && !text.includes('/') && !/\.com\b/i.test(text)) return `https://www.${site}.com/${encodeURIComponent(text.replace(/^@/, ''))}`;
  return `https://${text.replace(/^[a-z]+:\/*/i, '')}`;
}
