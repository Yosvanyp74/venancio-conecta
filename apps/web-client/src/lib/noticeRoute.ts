import type { Notification } from '@/types';

/** Página a la que lleva un aviso; `null` si no tiene ninguna propia en la web. */
export function noticeRoute({ type, data, actionUrl }: Notification): string | null {
  const id = (key: string) => (typeof data?.[key] === 'string' ? (data[key] as string) : undefined);
  const jobId = id('jobId');
  const listingId = id('listingId');
  if (type === 'JOB_APPLICATION' && jobId) {
    // Las candidaturas de un negocio se gestionan en su panel, que es otra web.
    if (data?.audience === 'business') return null;
    return data?.audience === 'owner' ? `/profile/day-jobs/${jobId}` : `/jobs/${jobId}`;
  }
  if (type === 'ALERT_MATCH') return jobId ? `/jobs/${jobId}` : listingId ? `/listings/${listingId}` : null;
  if (type === 'LISTING_UPDATE') return '/profile/listings';
  if (type === 'ORDER_UPDATE' && id('orderId')) return `/orders/${id('orderId')}`;
  if (type === 'NEW_MESSAGE' && id('senderId')) return `/messages/${id('senderId')}`;
  if (type === 'EVENT_REMINDER' && id('eventId')) return `/events/${id('eventId')}`;
  return actionUrl ?? null;
}
