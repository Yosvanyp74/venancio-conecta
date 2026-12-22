import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// La API nueva de expo-calendar no funciona en Expo Go; la «legacy» sí.
import * as Calendar from 'expo-calendar/legacy';
import type { Event } from '@/types';
import i18n from '@/utils/i18n';

const DEFAULT_EVENT_MS = 2 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

/**
 * - `saved`: está en el calendario (comprobado).
 * - `unverified`: se guardó desde la ficha del sistema, sin permiso para comprobarlo ni quitarlo.
 */
export type CalendarState = 'saved' | 'unverified' | 'none';

const flagKey = (event: Event) => `calendar:event:${event.id}`;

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

async function writableCalendars() {
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return all.filter((c) => c.allowsModifications);
}

/** Entradas del calendario con el mismo título y la misma hora de inicio que el evento. */
async function findSaved(event: Event) {
  const calendars = await writableCalendars();
  if (calendars.length === 0) return [];
  const start = new Date(event.startDate).getTime();
  const entries = await Calendar.getEventsAsync(
    calendars.map((c) => c.id),
    new Date(start - MINUTE),
    new Date(eventEnd(event).getTime() + MINUTE),
  );
  return entries.filter(
    (e) => e.title === event.title && Math.abs(new Date(e.startDate).getTime() - start) < MINUTE,
  );
}

/** Consulta sin pedir permiso: si no lo hay, solo sabe lo que se guardó desde la app. */
export async function getCalendarState(event: Event): Promise<CalendarState> {
  const { granted } = await Calendar.getCalendarPermissionsAsync();
  if (granted) return (await findSaved(event)).length > 0 ? 'saved' : 'none';
  return (await AsyncStorage.getItem(flagKey(event))) ? 'unverified' : 'none';
}

/** Guarda el evento una sola vez. Sin permiso abre la ficha del sistema para guardarlo a mano. */
export async function addEventToCalendar(event: Event): Promise<void> {
  try {
    const { granted } = await Calendar.requestCalendarPermissionsAsync();
    if (granted) {
      if ((await findSaved(event)).length > 0) return;
      let calendarId: string | undefined;
      if (Platform.OS === 'ios') {
        calendarId = (await Calendar.getDefaultCalendarAsync()).id;
      } else {
        const calendars = await writableCalendars();
        calendarId = (calendars.find((c) => c.isPrimary) ?? calendars[0])?.id;
      }
      if (!calendarId) throw new Error('No hay ningún calendario donde guardar');
      await Calendar.createEventAsync(calendarId, calendarData(event));
      return;
    }
    // Antes de iOS 17 la ficha también exige permiso.
    if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 17) {
      Alert.alert(i18n.t('mobile.common.error'), i18n.t('mobile.eventDetail.calendarDenied'));
      return;
    }
    const { action } = await Calendar.createEventInCalendarAsync(calendarData(event));
    // Android siempre responde «done», se haya guardado o no.
    if (action === 'saved') await AsyncStorage.setItem(flagKey(event), '1');
  } catch {
    Alert.alert(i18n.t('mobile.common.error'), i18n.t('mobile.eventDetail.calendarFailed'));
  }
}

/** Quita el evento del calendario y devuelve cómo estaba: `unverified` significa que hay que borrarlo a mano. */
export async function removeEventFromCalendar(event: Event): Promise<CalendarState> {
  const state = await getCalendarState(event);
  if (state === 'saved') {
    for (const entry of await findSaved(event)) await Calendar.deleteEventAsync(entry.id);
  }
  await AsyncStorage.removeItem(flagKey(event));
  return state;
}
