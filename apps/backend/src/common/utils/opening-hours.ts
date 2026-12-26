import { DEFAULT_TIMEZONE } from './timezone';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAY = 24 * 60;
const WEEK = 7 * DAY;

export interface OpenStatus {
  isOpen: boolean;
  /** Cuándo deja de valer; `null` si no cierra nunca. */
  changesAt: Date | null;
  /** Hora local («HH:MM») y día en que cierra o vuelve a abrir. */
  time: string | null;
  day: 'today' | 'tomorrow' | (typeof DAYS)[number] | null;
}

const minutes = (time: unknown): number | null => {
  const match = typeof time === 'string' ? TIME.exec(time) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/** Tramos abiertos en minutos desde el lunes a las 0:00. Un cierre antes de la apertura es ya del día siguiente. */
function openRanges(hours: unknown): [number, number][] {
  if (!hours || typeof hours !== 'object') return [];
  const ranges: [number, number][] = [];
  DAYS.forEach((name, i) => {
    const day = (hours as Record<string, { open?: unknown; close?: unknown; closed?: unknown } | undefined>)[name];
    const open = minutes(day?.open);
    let close = minutes(day?.close);
    if (!day || day.closed || open === null || close === null) return;
    if (close === DAY - 1) close = DAY; // 23:59 se usa para decir «hasta medianoche»
    ranges.push([i * DAY + open, i * DAY + (close > open ? close : close + DAY)]);
  });
  return ranges;
}

/** Minuto de la semana (lunes 0:00 = 0) en la zona dada. */
function weekMinute(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const day = DAYS.indexOf(get('weekday').toLowerCase() as (typeof DAYS)[number]);
  return day * DAY + Number(get('hour')) * 60 + Number(get('minute'));
}

/** Si un negocio está abierto ahora y cuándo cambia. `null` si no publicó un horario. No sabe de feriados. */
export function openStatus(hours: unknown, timezone?: string | null, now = new Date()): OpenStatus | null {
  const ranges = openRanges(hours);
  if (ranges.length === 0) return null;

  const minute = weekMinute(now, timezone || DEFAULT_TIMEZONE);
  // El fin de un tramo del domingo puede caer en el lunes: se mira también una semana antes.
  const endAt = (at: number) =>
    Math.max(-1, ...ranges.flatMap(([from, to]) => [0, WEEK].filter((w) => from <= at + w && at + w < to).map((w) => to - w)));

  let end = endAt(minute);
  const isOpen = end > minute;
  let change: number;
  if (isOpen) {
    // Une tramos pegados (hasta medianoche y desde las 0:00) para no anunciar un cierre que no hay.
    for (let next = endAt(end % WEEK); next > end % WEEK; next = endAt(end % WEEK)) {
      end += next - (end % WEEK);
      if (end - minute >= WEEK) return { isOpen, changesAt: null, time: null, day: null };
    }
    change = end;
  } else {
    change = Math.min(...ranges.map(([from]) => (from > minute ? from : from + WEEK)));
  }

  const daysAhead = Math.floor(change / DAY) - Math.floor(minute / DAY);
  const inDay = change % DAY;
  return {
    isOpen,
    changesAt: new Date(Math.floor(now.getTime() / 60_000) * 60_000 + (change - minute) * 60_000),
    time: `${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`,
    day: daysAhead === 0 ? 'today' : daysAhead === 1 ? 'tomorrow' : DAYS[Math.floor(change / DAY) % 7],
  };
}
