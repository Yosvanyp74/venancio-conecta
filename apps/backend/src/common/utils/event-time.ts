/** Un evento sin hora de fin se guarda con fin = inicio: se le suponen dos horas. */
export const DEFAULT_EVENT_MS = 2 * 60 * 60 * 1000;

export function eventHasEnded(event: { startDate: Date; endDate: Date }, now = new Date()): boolean {
  return Math.max(event.endDate.getTime(), event.startDate.getTime() + DEFAULT_EVENT_MS) < now.getTime();
}

/** Lo mismo como filtro de Prisma: eventos que aún no han terminado (incluye los que están en curso). */
export function notEndedWhere(now = new Date()) {
  return {
    OR: [{ endDate: { gte: now } }, { startDate: { gte: new Date(now.getTime() - DEFAULT_EVENT_MS) } }],
  };
}
