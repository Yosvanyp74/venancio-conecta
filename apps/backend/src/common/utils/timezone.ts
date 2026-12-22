// Utilidades de zona horaria sin dependencias externas (Intl).
export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Fecha local (YYYY-MM-DD) de un instante en la zona dada. */
export function dayKeyInTz(date: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(date);
}

/** Suma días a una clave YYYY-MM-DD (aritmética de calendario, sin zona). */
export function addDaysToKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Diferencia (ms) entre la hora local de la zona y UTC en un instante dado. */
function offsetMs(tz: string, atUtcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(atUtcMs));
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute, +v.second);
  return asUtc - Math.floor(atUtcMs / 1000) * 1000;
}

/** Hora local (0–23) de un instante en la zona dada. */
export function hourInTz(date: Date, tz: string): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(date));
}

/** Instante (UTC) de una fecha y hora local `YYYY-MM-DDTHH:MM` en la zona dada. */
export function zonedDateTime(local: string, tz: string): Date {
  const guess = Date.parse(`${local.slice(0, 16)}:00Z`);
  const first = guess - offsetMs(tz, guess);
  return new Date(guess - offsetMs(tz, first));
}

/** Instante (UTC) en que empieza el día local `dateKey` (YYYY-MM-DD) en la zona dada. */
export function startOfZonedDay(dateKey: string, tz: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetMs(tz, guess);
  t = guess - offsetMs(tz, t); // segunda pasada: corrige cambios de horario de verano
  return new Date(t);
}
