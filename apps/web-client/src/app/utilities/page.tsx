'use client';

import { Navigation, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatDuty, useNow, useUtilities } from '@/lib/hooks/useUtilities';
import { formatShortDate } from '@/lib/utils';
import { dutiesAfter, dutiesNow, EMERGENCY_NUMBERS, mapUrl, nextDepartures } from '@/types';
import type { BusRoute } from '@/types';

const NEXT_SHOWN = 4;
const UPCOMING_SHOWN = 5;

function PhoneRow({ name, detail, phone }: { name: string; detail?: string | null; phone: string }) {
  const { t } = useTranslation();
  return (
    <li>
      <a
        href={`tel:${phone.replace(/[^\d+]/g, '')}`}
        className="flex min-h-11 items-center gap-3 py-2 hover:text-primary-700"
        aria-label={`${t('mobile.utilities.callTo', { name })}: ${phone}`}
      >
        <span className="flex-1">
          <span className="block font-medium text-gray-900">{name}</span>
          {detail && <span className="block text-sm text-gray-500">{detail}</span>}
        </span>
        <span className="font-semibold text-primary-700">{phone}</span>
        <Phone className="h-4 w-4 text-primary-600" aria-hidden="true" />
      </a>
    </li>
  );
}

function RouteCard({ route, now, timezone }: { route: BusRoute; now: Date; timezone: string }) {
  const { t } = useTranslation();
  const next = nextDepartures(route, now, timezone);
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-gray-900">{route.origin} → {route.destination}</h3>
      {route.company && <p className="text-sm text-gray-500">{route.company}</p>}
      <p className="mt-3 text-sm text-gray-600">
        {next
          ? next.when === 'today' ? t('mobile.utilities.nextToday') : t('mobile.utilities.nextTomorrow')
          : t('mobile.utilities.noDepartures')}
      </p>
      {next && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {next.times.slice(0, NEXT_SHOWN).map((time, i) => (
            <li
              key={time}
              className={`rounded-md px-2.5 py-1 font-semibold ${i === 0 && next.when === 'today' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'}`}
            >
              {time}
            </li>
          ))}
        </ul>
      )}
      <details className="mt-4 border-t border-gray-100 pt-3 text-sm">
        <summary className="cursor-pointer font-medium text-primary-700">{t('web.utilities.timetable')}</summary>
        <dl className="mt-3 space-y-3">
          {(['weekdays', 'saturdays', 'sundays'] as const).map((day) => (
            <div key={day}>
              <dt className="font-medium text-gray-700">{t(`mobile.utilities.days.${day}`)}</dt>
              <dd className="text-gray-600">{route[day].length > 0 ? route[day].join(' · ') : t('mobile.utilities.noService')}</dd>
            </div>
          ))}
        </dl>
        {route.note && <p className="mt-3 text-gray-600">{route.note}</p>}
        {route.phone && <ul className="mt-2"><PhoneRow name={route.company || t('mobile.utilities.info')} phone={route.phone} /></ul>}
        <p className="mt-3 text-gray-500">{t('mobile.utilities.updated', { date: formatShortDate(route.updatedAt) })}</p>
      </details>
    </div>
  );
}

export default function UtilitiesPage() {
  const { t } = useTranslation();
  const now = useNow();
  const { data, isLoading, isError, refetch } = useUtilities();
  const current = data ? dutiesNow(data.duties, now) : [];
  const upcoming = data ? dutiesAfter(data.duties, now).slice(0, UPCOMING_SHOWN) : [];
  const heading = 'text-xl font-semibold text-gray-900';

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('mobile.utilities.title')}</h1>
        {data && <p className="mt-1 text-gray-500">{data.cityName}</p>}
      </div>

      {isLoading && <div className="flex justify-center py-8"><LoadingSpinner size="lg" /></div>}
      {isError && !data && <ErrorMessage onRetry={() => { void refetch(); }} />}

      {data && (
        <section className="space-y-4">
          <h2 className={heading}>{t('mobile.utilities.pharmacyNow')}</h2>
          {current.length > 0 ? (
            current.map((duty) => (
              <div key={duty.id} className="rounded-xl border border-accent-300 bg-accent-50 p-5">
                <h3 className="text-lg font-semibold text-gray-900">{duty.pharmacy.name}</h3>
                {duty.pharmacy.address && <p className="text-gray-700">{duty.pharmacy.address}</p>}
                <p className="text-sm text-gray-600">{t('mobile.utilities.until', { date: formatDuty(duty.endsAt, data.timezone) })}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {duty.pharmacy.phone && (
                    <a href={`tel:${duty.pharmacy.phone}`} className="btn-primary min-h-11">
                      <Phone className="mr-1.5 h-4 w-4" aria-hidden="true" /> {duty.pharmacy.phone}
                    </a>
                  )}
                  {duty.pharmacy.address && (
                    <a
                      href={mapUrl(duty.pharmacy.name, duty.pharmacy.address, data.cityName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary min-h-11"
                    >
                      <Navigation className="mr-1.5 h-4 w-4" aria-hidden="true" /> {t('mobile.utilities.map')}
                    </a>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="rounded-xl bg-white p-5 text-gray-600 shadow-sm">{t('mobile.utilities.noPharmacy')}</p>
          )}
          {upcoming.length > 0 && (
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-gray-900">{t('mobile.utilities.upcoming')}</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {upcoming.map((duty) => (
                  <li key={duty.id} className="flex justify-between gap-4">
                    <span className="text-gray-900">{duty.pharmacy.name}</span>
                    <span className="text-gray-500">{formatDuty(duty.startsAt, data.timezone)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* No depende de la API: se ve siempre. */}
      <section className="space-y-4">
        <h2 className={heading}>{t('mobile.utilities.emergencies')}</h2>
        <ul className="divide-y divide-gray-100 rounded-xl bg-white px-5 py-2 shadow-sm">
          {EMERGENCY_NUMBERS.map(({ key, phone }) => (
            <PhoneRow key={key} name={t(`mobile.utilities.emergency.${key}`)} phone={phone} />
          ))}
        </ul>
      </section>

      {data && (
        <section className="space-y-4">
          <h2 className={heading}>{t('mobile.utilities.buses')}</h2>
          {data.busRoutes.length > 0 ? (
            <>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                {data.busRoutes.map((route) => <RouteCard key={route.id} route={route} now={now} timezone={data.timezone} />)}
              </div>
              <p className="text-sm text-gray-500">{t('mobile.utilities.busNotice')}</p>
            </>
          ) : (
            <p className="rounded-xl bg-white p-5 text-gray-600 shadow-sm">{t('mobile.utilities.noBuses')}</p>
          )}
        </section>
      )}

      {data && data.phones.length > 0 && (
        <section className="space-y-4">
          <h2 className={heading}>{t('mobile.utilities.phones')}</h2>
          <ul className="divide-y divide-gray-100 rounded-xl bg-white px-5 py-2 shadow-sm">
            {data.phones.map((p) => <PhoneRow key={p.id} name={p.name} detail={p.description} phone={p.phone} />)}
          </ul>
        </section>
      )}
    </div>
  );
}
