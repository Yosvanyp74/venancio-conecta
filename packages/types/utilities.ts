// Utilidad pública de una ciudad (GET /utilities).

export interface Pharmacy {
  id: string;
  cityId?: string;
  name: string;
  address?: string | null;
  phone?: string | null;
}

/** Guardia de una farmacia, de un instante a otro. */
export interface PharmacyDuty {
  id: string;
  startsAt: string;
  endsAt: string;
  pharmacy: Pharmacy;
}

/** Salidas en hora local de la ciudad («HH:MM»), ordenadas. */
export interface BusRoute {
  id: string;
  origin: string;
  destination: string;
  company?: string | null;
  phone?: string | null;
  note?: string | null;
  weekdays: string[];
  saturdays: string[];
  sundays: string[];
  updatedAt: string;
}

export interface UsefulPhone {
  id: string;
  name: string;
  phone: string;
  description?: string | null;
  order: number;
}

export interface PublicUtilities {
  cityName: string;
  timezone: string;
  /** Guardias vigentes y de los próximos 14 días. */
  duties: PharmacyDuty[];
  busRoutes: BusRoute[];
  phones: UsefulPhone[];
}

/** Datos del panel: GET /utilities/admin/:cityId. */
export interface AdminUtilities extends Omit<PublicUtilities, 'cityName'> {
  pharmacies: Pharmacy[];
}

/** Números nacionales de Brasil: iguales en todas las ciudades y siempre disponibles, aun sin internet. */
export const EMERGENCY_NUMBERS = [
  { key: 'samu', phone: '192' },
  { key: 'police', phone: '190' },
  { key: 'fire', phone: '193' },
  { key: 'civilDefense', phone: '199' },
  { key: 'women', phone: '180' },
  { key: 'emotional', phone: '188' },
] as const;

export function dutiesNow(duties: PharmacyDuty[], now: Date): PharmacyDuty[] {
  return duties.filter((d) => new Date(d.startsAt) <= now && now < new Date(d.endsAt));
}

export function dutiesAfter(duties: PharmacyDuty[], now: Date): PharmacyDuty[] {
  return duties.filter((d) => new Date(d.startsAt) > now);
}

export type BusDay = 'weekdays' | 'saturdays' | 'sundays';

/** Tipo de día y hora («HH:MM») en la zona de la ciudad. */
export function busClock(now: Date, timezone: string): { day: BusDay; tomorrow: BusDay; time: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const days: Record<string, [BusDay, BusDay]> = {
    Fri: ['weekdays', 'saturdays'],
    Sat: ['saturdays', 'sundays'],
    Sun: ['sundays', 'weekdays'],
  };
  const [day, tomorrow] = days[get('weekday')] ?? ['weekdays', 'weekdays'];
  return { day, tomorrow, time: `${get('hour').padStart(2, '0')}:${get('minute').padStart(2, '0')}` };
}

/** Próximas salidas: las que quedan hoy o, si ya no hay, las de mañana. `null` si no sale ninguno de los dos días. */
export function nextDepartures(route: BusRoute, now: Date, timezone: string): { when: 'today' | 'tomorrow'; times: string[] } | null {
  const { day, tomorrow, time } = busClock(now, timezone);
  const today = route[day].filter((t) => t >= time);
  if (today.length > 0) return { when: 'today', times: today };
  return route[tomorrow].length > 0 ? { when: 'tomorrow', times: route[tomorrow] } : null;
}
