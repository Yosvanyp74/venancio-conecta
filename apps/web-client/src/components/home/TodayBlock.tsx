'use client';

import Link from 'next/link';
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OpenBadge } from '@/components/businesses/OpenBadge';
import { SafeImage } from '@/components/common/SafeImage';
import { formatDuty, useNow, useUtilities } from '@/lib/hooks/useUtilities';
import { dutiesNow } from '@/types';
import type { Business, Event } from '@/types';
import { MoreLink } from './HomeSection';

const DEFAULT_ZONE = 'America/Sao_Paulo';

/** «Hoje em Venâncio Aires»: farmacia de guardia, abiertos ahora y próximos eventos. Lo que no tiene datos no sale. */
export function TodayBlock({ cityName, open, events }: { cityName: string; open: Business[]; events: Event[] }) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const { data } = useUtilities();
  const timezone = data?.timezone ?? DEFAULT_ZONE;
  const locale = i18n.language?.startsWith('es') ? 'es' : 'pt-BR';
  const inCity = (date: Date | string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: timezone, ...options }).format(new Date(date));
  // Si no hay guardia vigente queda el acceso: nunca se enseña una farmacia que no toca.
  const duty = data ? dutiesNow(data.duties, now)[0] : undefined;
  const column = 'border-gray-200 py-6 first:pt-0 last:pb-0 max-lg:border-t max-lg:first:border-t-0 lg:border-l lg:px-8 lg:py-0 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0';

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{t('common.home.todayTitle', { city: cityName })}</h2>
          <p className="text-gray-600" suppressHydrationWarning>{inCity(now, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="lg:grid lg:auto-cols-fr lg:grid-flow-col">
          <div className={column}>
            <h3 className="font-semibold text-gray-900">{duty ? t('common.home.onCall') : t('common.home.quickAccess.utilities')}</h3>
            {duty ? (
              <>
                <p className="mt-3 text-xl font-bold text-primary-700">{duty.pharmacy.name}</p>
                {duty.pharmacy.address && <p className="mt-1 text-sm text-gray-600">{duty.pharmacy.address}</p>}
                <p className="mt-1 text-sm text-gray-600">{t('mobile.utilities.until', { date: formatDuty(duty.endsAt, timezone) })}</p>
                {duty.pharmacy.phone && (
                  <a href={`tel:${duty.pharmacy.phone}`} className="btn-primary mt-4 min-h-11">
                    <Phone className="mr-2 h-4 w-4" aria-hidden="true" /> {duty.pharmacy.phone}
                  </a>
                )}
              </>
            ) : (
              <p className="mt-3 text-gray-600">{t('common.home.onCallEmpty')}</p>
            )}
            <div className="mt-2"><MoreLink href="/utilities">{t('common.home.openUtilities')}</MoreLink></div>
          </div>

          {open.length > 0 && (
            <div className={column}>
              <h3 className="font-semibold text-gray-900">{t('common.home.openNow')}</h3>
              <ul className="mt-2">
                {open.map((b) => (
                  <li key={b.id}>
                    <Link href={`/businesses/${b.slug ?? b.id}`} className="-mx-2 flex min-h-14 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-50">
                      {b.logo ? (
                        <SafeImage src={b.logo} alt="" className="h-10 w-10 flex-shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50 font-bold text-primary-700" aria-hidden="true">{b.name[0]}</span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900">{b.name}</span>
                        <OpenBadge status={b.openStatus} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <MoreLink href="/businesses?open=1">{t('common.home.seeOpen')}</MoreLink>
            </div>
          )}

          {events.length > 0 && (
            <div className={column}>
              <h3 className="font-semibold text-gray-900">{t('common.home.nextEvents')}</h3>
              <ul className="mt-2">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`} className="-mx-2 flex min-h-14 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-50">
                      <span className="w-12 flex-shrink-0 rounded-lg bg-accent-100 py-1 text-center text-accent-900">
                        <span className="block text-lg font-bold leading-tight">{inCity(e.startDate, { day: 'numeric' })}</span>
                        <span className="block text-xs leading-tight">{inCity(e.startDate, { month: 'short' }).replace('.', '')}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900">{e.title}</span>
                        <span className="block truncate text-sm text-gray-600">
                          {inCity(e.startDate, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} · {e.isOnline ? t('web.events.online') : e.location}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <MoreLink href="/events">{t('common.home.seeAllBusinesses')}</MoreLink>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
