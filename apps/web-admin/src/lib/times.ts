/**
 * Lee horarios escritos o pegados tal como los publican las empresas: «7:00, 12h15 18.30 9h».
 * Devuelve «HH:MM», o `null` si algo no es una hora (mejor avisar que perder una salida).
 */
export function parseTimes(text: string): string[] | null {
  const times: string[] = [];
  for (const token of text.split(/[\s,;|·]+/).filter((x) => x && x !== '-')) {
    const match = /^(\d{1,2})(?:[:.h](\d{2})h?|h)$/i.exec(token);
    if (!match) return null;
    const [hour, minute] = [Number(match[1]), Number(match[2] ?? 0)];
    if (hour > 23 || minute > 59) return null;
    times.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
  }
  return times;
}
