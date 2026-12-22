import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// La API nueva de expo-calendar no funciona en Expo Go; la «legacy» sí.
import * as Calendar from 'expo-calendar/legacy';
import { eventsApi } from '@/api/events';
import type { Event } from '@/types';
import { formatDateTime } from '@/utils/format';
import i18n from '@/utils/i18n';

const DEFAULT_EVENT_MS = 2 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

/**
 * - `saved`: está en el calendario (comprobado).
 * - `unverified`: se guardó desde la ficha del sistema, sin permiso para comprobarlo ni quitarlo.
 */
export type CalendarState = 'saved' | 'unverified' | 'none';

/**
 * Lo que la app recuerda de cada evento guardado, para moverlo o quitarlo si el organizador lo cambia.
 * `ids` vacío: se quitó porque el evento se canceló (si se reactiva, se repone).
 */
interface SavedRecord {
  ids: string[];
  title: string;
  start: string;
  end: string;
  location: string;
  /** Versión del evento ya aplicada: datos más viejos (una caché) no deben deshacer un cambio. */
  updatedAt: string;
}

const PREFIX = 'calendar:event:';
const recordKey = (id: string) => `${PREFIX}${id}`;
/** Guardado desde la ficha del sistema, sin permiso para tocarlo después. */
const UNVERIFIED = '1';

async function readRecord(id: string): Promise<SavedRecord | null> {
  const raw = await AsyncStorage.getItem(recordKey(id));
  return raw && raw !== UNVERIFIED ? (JSON.parse(raw) as SavedRecord) : null;
}

const remember = (event: Event, ids: string[]) =>
  AsyncStorage.setItem(recordKey(event.id), JSON.stringify({ ids, ...snapshot(event), updatedAt: event.updatedAt ?? '' }));

// De uno en uno: una sincronización y un toque en el botón a la vez podrían duplicar el evento.
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

/** Fin del evento; sin hora de fin (fin = inicio) se le suponen dos horas, igual que en la API. */
export function eventEnd(event: Pick<Event, 'startDate' | 'endDate'>): Date {
  const start = new Date(event.startDate).getTime();
  const end = new Date(event.endDate).getTime();
  return new Date(end > start ? end : start + DEFAULT_EVENT_MS);
}

function calendarData(event: Event) {
  return {
    title: event.title,
    startDate: new Date(event.startDate),
    endDate: eventEnd(event),
    timeZone: event.timezone,
    location: event.isOnline
      ? event.onlineLink ?? undefined
      : [event.location, event.address].filter(Boolean).join(', '),
    notes: event.description,
    // Avisos: un día y una hora antes.
    alarms: [{ relativeOffset: -24 * 60 }, { relativeOffset: -60 }],
  };
}

function snapshot(event: Event) {
  const data = calendarData(event);
  return {
    title: data.title,
    start: data.startDate.toISOString(),
    end: data.endDate.toISOString(),
    location: data.location ?? '',
  };
}

async function writableCalendars() {
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return all.filter((c) => c.allowsModifications);
}

async function exists(id: string) {
  try {
    return !!(await Calendar.getEventAsync(id));
  } catch {
    return false; // la persona lo borró desde el calendario
  }
}

/** Entradas de este evento: las que guardó la app o, si no consta ninguna, las de igual título y hora. */
async function findSaved(event: Event): Promise<string[]> {
  const record = await readRecord(event.id);
  const known: string[] = [];
  for (const id of record?.ids ?? []) if (await exists(id)) known.push(id);
  if (known.length > 0) return known;

  const calendars = await writableCalendars();
  if (calendars.length === 0) return [];
  const start = new Date(event.startDate).getTime();
  const entries = await Calendar.getEventsAsync(
    calendars.map((c) => c.id),
    new Date(start - MINUTE),
    new Date(eventEnd(event).getTime() + MINUTE),
  );
  return entries
    .filter((e) => e.title === event.title && Math.abs(new Date(e.startDate).getTime() - start) < MINUTE)
    .map((e) => e.id);
}

async function createEntry(event: Event): Promise<string> {
  let calendarId: string | undefined;
  if (Platform.OS === 'ios') {
    calendarId = (await Calendar.getDefaultCalendarAsync()).id;
  } else {
    const calendars = await writableCalendars();
    calendarId = (calendars.find((c) => c.isPrimary) ?? calendars[0])?.id;
  }
  if (!calendarId) throw new Error('No hay ningún calendario donde guardar');
  return Calendar.createEventAsync(calendarId, calendarData(event));
}

type Change = 'moved' | 'removed' | 'restored';

/** Deja el calendario como está el evento ahora. Devuelve el cambio que conviene contar, si lo hubo. */
async function reconcile(event: Event): Promise<Change | null> {
  const record = await readRecord(event.id);
  if (!record || (event.updatedAt && event.updatedAt <= record.updatedAt)) return null;

  if (event.status === 'CANCELLED') {
    let removed = false;
    for (const id of record.ids) {
      if (!(await exists(id))) continue;
      await Calendar.deleteEventAsync(id);
      removed = true;
    }
    if (removed || record.ids.length === 0) await remember(event, []);
    else await AsyncStorage.removeItem(recordKey(event.id));
    return removed ? 'removed' : null;
  }

  if (record.ids.length === 0) {
    if (eventEnd(event) < new Date()) return null;
    await remember(event, [await createEntry(event)]);
    return 'restored';
  }

  const ids: string[] = [];
  for (const id of record.ids) if (await exists(id)) ids.push(id);
  if (ids.length === 0) {
    // Lo borró la persona: no se vuelve a poner.
    await AsyncStorage.removeItem(recordKey(event.id));
    return null;
  }
  const now = snapshot(event);
  const moved = now.start !== record.start || now.end !== record.end || now.location !== record.location;
  if (moved || now.title !== record.title) {
    for (const id of ids) await Calendar.updateEventAsync(id, calendarData(event));
  }
  await remember(event, ids);
  return moved ? 'moved' : null;
}

function tell(changes: { event: Event; change: Change }[]) {
  if (changes.length === 0) return;
  Alert.alert(
    i18n.t('mobile.calendarSync.title'),
    changes
      .map(({ event, change }) =>
        i18n.t(`mobile.calendarSync.${change}`, { title: event.title, date: formatDateTime(event.startDate) }),
      )
      .join('\n\n'),
  );
}

/**
 * Repasa los eventos guardados y aplica en el calendario los cambios del organizador.
 * No pide permiso. Devuelve true si cambió algo.
 */
export function syncCalendar(): Promise<boolean> {
  return exclusive(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    if (keys.length === 0 || !(await Calendar.getCalendarPermissionsAsync()).granted) return false;

    const changes: { event: Event; change: Change }[] = [];
    for (const key of keys) {
      const id = key.slice(PREFIX.length);
      try {
        const record = await readRecord(id);
        if (!record) continue;
        if (Date.now() - new Date(record.end).getTime() > 7 * 24 * 60 * MINUTE) {
          await AsyncStorage.removeItem(key); // ya pasó: no hay nada más que vigilar
          continue;
        }
        const event = await eventsApi.getById(id);
        const change = await reconcile(event);
        if (change) changes.push({ event, change });
      } catch (error) {
        // Sin conexión, por ejemplo: se reintenta la próxima vez que se abra la app.
        console.warn('[calendario] no se pudo revisar el evento', id, error);
      }
    }
    tell(changes);
    return changes.length > 0;
  });
}

/** Consulta sin pedir permiso: si no lo hay, solo sabe lo que se guardó desde la app. */
export function getCalendarState(event: Event): Promise<CalendarState> {
  return exclusive(async () => {
    const { granted } = await Calendar.getCalendarPermissionsAsync();
    if (!granted) return (await AsyncStorage.getItem(recordKey(event.id))) === UNVERIFIED ? 'unverified' : 'none';
    const change = await reconcile(event);
    if (change) tell([{ event, change }]);
    const ids = await findSaved(event);
    // Guardado sin que conste (a mano o con otra versión de la app): desde ahora también se vigila.
    if (ids.length > 0 && !(await readRecord(event.id))?.ids.length) await remember(event, ids);
    return ids.length > 0 ? 'saved' : 'none';
  });
}

/** Guarda el evento una sola vez. Sin permiso abre la ficha del sistema para guardarlo a mano. */
export async function addEventToCalendar(event: Event): Promise<void> {
  try {
    const { granted } = await Calendar.requestCalendarPermissionsAsync();
    if (granted) {
      await exclusive(async () => {
        const saved = await findSaved(event);
        await remember(event, saved.length > 0 ? saved : [await createEntry(event)]);
      });
      return;
    }
    // Antes de iOS 17 la ficha también exige permiso.
    if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 17) {
      Alert.alert(i18n.t('mobile.common.error'), i18n.t('mobile.eventDetail.calendarDenied'));
      return;
    }
    const { action } = await Calendar.createEventInCalendarAsync(calendarData(event));
    // Android siempre responde «done», se haya guardado o no.
    if (action === 'saved') await AsyncStorage.setItem(recordKey(event.id), UNVERIFIED);
  } catch {
    Alert.alert(i18n.t('mobile.common.error'), i18n.t('mobile.eventDetail.calendarFailed'));
  }
}

/** Quita el evento del calendario y devuelve cómo estaba: `unverified` significa que hay que borrarlo a mano. */
export function removeEventFromCalendar(event: Event): Promise<CalendarState> {
  return exclusive(async () => {
    const { granted } = await Calendar.getCalendarPermissionsAsync();
    let state: CalendarState = 'none';
    if (granted) {
      // Dos vueltas: primero las que constan y después posibles copias de igual título y hora.
      for (let round = 0; round < 2; round++) {
        const ids = await findSaved(event);
        if (ids.length === 0) break;
        state = 'saved';
        for (const id of ids) await Calendar.deleteEventAsync(id);
      }
    } else if ((await AsyncStorage.getItem(recordKey(event.id))) === UNVERIFIED) {
      state = 'unverified';
    }
    await AsyncStorage.removeItem(recordKey(event.id));
    return state;
  });
}
