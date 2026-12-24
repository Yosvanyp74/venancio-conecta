'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { adsApi } from '@/lib/api/ads';
import { cn } from '@/lib/utils';
import type { BannerPlacement } from '@/types';

/** Publicidad de un comercio. No ocupa sitio si no hay ninguna, si está apagada o si la imagen no carga. */
export function AdBanner({ placement, className }: { placement: BannerPlacement; className?: string }) {
  const { t } = useTranslation();
  const [failedId, setFailedId] = useState<string | null>(null);
  const { data: banner } = useQuery({ queryKey: ['ads', placement], queryFn: () => adsApi.banner(placement), refetchOnWindowFocus: false });
  if (!banner || failedId === banner.id) return null;

  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.image}
        alt={banner.title}
        className="aspect-[3/1] w-full object-cover"
        onLoad={() => adsApi.track(banner.id, 'view')}
        onError={() => setFailedId(banner.id)}
      />
      <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{t('marketplace.ads.label')}</span>
    </>
  );
  const props = { className: 'relative block overflow-hidden rounded-xl', onClick: () => adsApi.track(banner.id, 'click') };
  return (
    <aside className={cn('mx-auto w-full max-w-2xl', className)} aria-label={t('marketplace.ads.label')}>
      {banner.link ? (
        <a href={banner.link} target="_blank" rel="noopener noreferrer sponsored" {...props}>{content}</a>
      ) : banner.businessId ? (
        <Link href={`/businesses/${banner.businessId}`} {...props}>{content}</Link>
      ) : (
        <div className="relative overflow-hidden rounded-xl">{content}</div>
      )}
    </aside>
  );
}
