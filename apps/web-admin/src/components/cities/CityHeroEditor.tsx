'use client';
import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import apiClient from '@/lib/api/client';
import { notifyError } from '@/lib/notify';
import type { CityHeroConfig } from '@/types';
import { cityHeroAppearance, cityHeroGeometry, cityHeroImageUrl, type HeroViewport } from '../../../../../packages/brand/cityHero';

type Props = { city: CityHeroConfig; name: string; onChange: (patch: CityHeroConfig) => void; onUploading: (value: boolean) => void };

function Preview({ city, name, mode, onChange }: { city: CityHeroConfig; name: string; mode: HeroViewport; onChange: Props["onChange"] }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(183.25);
  const [available, setAvailable] = useState(300);
  const [natural, setNatural] = useState({src: "", width: 1, height: 1});
  const [failedImage, setFailedImage] = useState<string>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    if (ref.current) observer.observe(ref.current);
    const heightObserver = new ResizeObserver(() => { if (content.current) setContentHeight(content.current.offsetHeight); });
    if (content.current) heightObserver.observe(content.current);
    return () => { observer.disconnect(); heightObserver.disconnect(); };
  }, []);
  const mobile = mode === 'mobile';
  const width = mobile ? 390 : 1120;
  const height = mobile ? contentHeight : 173;
  const scale = Math.min(1, available / width);
  const appearance = cityHeroAppearance(city, mode);
  const src = cityHeroImageUrl(city.heroImage, apiClient.defaults.baseURL!);
  const prefix = mobile ? 'heroMobile' : 'heroDesktop';
  const zoomKey = `${prefix}Zoom` as 'heroMobileZoom' | 'heroDesktopZoom';
  const geometry = cityHeroGeometry(natural.width, natural.height, width, height, city, mode);
  const ready = !!src && natural.src === src;
  return <div ref={ref} className="min-w-0">
    <p className="mb-2 font-medium">{t(`marketplace.admin.cities.hero.${mode}`)}</p>
    <div className="relative overflow-hidden rounded-xl" style={{ height: height * scale }}>
      <div ref={content} style={{ width, height: mobile ? undefined : height, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative', overflow: 'hidden', background: appearance.background, color: appearance.color, fontFamily: 'Geist, sans-serif' }}>
        {src && src !== failedImage && <img src={src} alt="" onError={() => setFailedImage(src)} onLoad={e => setNatural({src, width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight})} style={{ position: 'absolute', maxWidth: 'none', width: geometry.width, height: geometry.height, left: geometry.left, top: geometry.top, visibility: ready ? 'visible' : 'hidden' }} />}
        <div style={{ position: 'absolute', inset: 0, background: appearance.shade }} />
        <div style={{ position: 'relative', padding: mobile ? '20px 16px 16px' : '20px 28px', display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ width: mobile ? '100%' : 448 }}>
            {mobile && <p style={{ fontSize: 14, lineHeight: '17.5px', fontWeight: 700 }}>{t('web.reference.greetingAfternoon')}</p>}
            <p style={{ fontSize: mobile ? 26 : 30, lineHeight: mobile ? '26px' : '37.5px', fontWeight: 800, letterSpacing: mobile ? '-.65px' : '-.75px', marginTop: mobile ? 2 : 0 }}>{mobile ? t('web.reference.welcome', { city: name }) : <>{t('web.reference.desktopTitle')}<br/><span style={{color: 'white'}}>{t('web.reference.desktopAccent')}</span></>}</p>
            <p style={{ fontSize: mobile ? 13 : 14, lineHeight: mobile ? '17.875px' : '22.75px', color: '#ffffffe6', marginTop: mobile ? 6 : 12, maxWidth: mobile ? 224 : 448 }}>{t(mobile ? 'web.reference.heroSubtitle' : 'web.reference.desktopSubtitle')}</p>
            {mobile && <div style={{ marginTop: 12, background: 'white', color: '#94a3b8', height: 48, padding: '12px 16px', lineHeight: '24px', borderRadius: 999, fontSize: 16 }}>⌕ {t('web.reference.search')}</div>}
          </div>
        </div>
      </div>
    </div>
    <div className="mt-3 space-y-3">
      <label className="block"><span className="block text-xs">{t('marketplace.admin.cities.hero.zoom')} · {city[zoomKey] ?? 100}%</span><input className="w-full" type="range" min="1" max="300" step="1" value={city[zoomKey] ?? 100} disabled={!ready} onChange={e => onChange({ [zoomKey]: Number(e.target.value) })}/></label>
      <div className="flex flex-wrap gap-3 text-xs font-medium text-primary-700">
        <button type="button" disabled={!ready} onClick={() => onChange({ [zoomKey]: geometry.fitZoom, [`${prefix}X`]: 50, [`${prefix}Y`]: 50 })}>{t('marketplace.admin.cities.hero.fit')}</button>
        <button type="button" disabled={!ready} onClick={() => onChange({ [zoomKey]: 100, [`${prefix}X`]: 50, [`${prefix}Y`]: 50 })}>{t('marketplace.admin.cities.hero.fill')}</button>
      </div>
      <div className="grid grid-cols-2 gap-4">{(['X','Y'] as const).map(axis => {
        const key = `${prefix}${axis}` as 'heroMobileX' | 'heroMobileY' | 'heroDesktopX' | 'heroDesktopY';
        const movable = axis === 'X' ? geometry.canMoveX : geometry.canMoveY;
        return <label key={axis}><span className="block text-xs">{t(`marketplace.admin.cities.hero.${axis === 'X' ? 'horizontal' : 'vertical'}`)} · {city[key] ?? 50}%</span><input className="w-full" type="range" min="0" max="100" step="1" value={city[key] ?? 50} disabled={!ready || !movable} onChange={e => onChange({ [key]: Number(e.target.value) })}/></label>;
      })}</div>
      {ready && (!geometry.canMoveX || !geometry.canMoveY) && <p className="text-xs text-gray-500">{t('marketplace.admin.cities.hero.noMargin')}</p>}
    </div>
    {src && src === failedImage && <p role="alert" className="mt-1 text-xs text-red-700">{t('marketplace.admin.cities.hero.imageError')}</p>}
  </div>;
}

export function CityHeroEditor({ city, name, onChange, onUploading }: Props) {
  const { t } = useTranslation();
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData(); body.append('file', file);
      return (await apiClient.post<{url: string}>('/uploads/image?folder=cities', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url;
    },
    onMutate: () => onUploading(true),
    onSuccess: (heroImage) => onChange({ heroImage, heroDesktopX: 50, heroDesktopY: 50, heroMobileX: 50, heroMobileY: 50, heroDesktopZoom: 100, heroMobileZoom: 100 }),
    onError: (error) => notifyError('action', error),
    onSettled: () => onUploading(false),
  });
  return <fieldset className="min-w-0 space-y-4 rounded-xl border border-gray-200 p-4 sm:col-span-2">
    <legend className="px-1 font-semibold">{t('marketplace.admin.cities.hero.title')}</legend>
    <p className="text-xs text-gray-500">{t('marketplace.admin.cities.hero.hint')}</p>
    <label className="block"><span className="mb-2 block font-medium">{t('marketplace.admin.cities.hero.photo')}</span><input type="file" accept="image/*" disabled={upload.isPending} onChange={e => { const file = e.target.files?.[0]; if (file) upload.mutate(file); e.target.value = ''; }} /></label>
    {upload.isPending && <p role="status">{t('common.status.loading')}</p>}
    {city.heroImage && <button type="button" className="text-sm font-medium text-primary-700" disabled={upload.isPending} onClick={() => onChange({ heroImage: null })}>{t('marketplace.admin.cities.hero.remove')}</button>}
    {(['desktop', 'mobile'] as const).map(mode => <div key={mode} className="space-y-3 border-t border-gray-100 pt-3">
      <Preview city={city} name={name} mode={mode} onChange={onChange}/>
    </div>)}
  </fieldset>;
}
