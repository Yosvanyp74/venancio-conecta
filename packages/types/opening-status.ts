import type { OpenStatus } from './common';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** «Aberto · até 18:00» o «Fechado · abre amanhã às 08:00». `null` si no se sabe o si la respuesta ya quedó vieja. */
export function openStatusLabel(status: OpenStatus | null | undefined, t: Translate, now = new Date()): string | null {
  if (!status || (status.changesAt && new Date(status.changesAt) <= now)) return null;
  const { isOpen, time, day } = status;
  if (isOpen) return time ? t('common.openStatus.openUntil', { time }) : t('common.openStatus.open24');
  if (day === 'today') return t('common.openStatus.opensToday', { time });
  if (day === 'tomorrow') return t('common.openStatus.opensTomorrow', { time });
  return t('common.openStatus.opensOn', { day: t(`mobile.enums.day.${day}`).toLowerCase(), time });
}
