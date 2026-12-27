import { portal } from './tokens';
import type { CityHeroConfig } from '../types/cities';

export type HeroViewport = 'desktop' | 'mobile';
/** Compartido por la portada y el editor: el mismo recorte y las mismas capas. */
export function cityHeroAppearance(city: CityHeroConfig, _mode: HeroViewport) {
  return {
    background: portal.green[700],
    shade: !city.heroImage ? 'none' : `linear-gradient(to right, ${portal.green[800]}, color-mix(in srgb, ${portal.green[700]} 88%, transparent) 52%, color-mix(in srgb, ${portal.green[800]} 45%, transparent))`,
    color: '#fff',
  };
}

export function cityHeroImageUrl(image: string | null | undefined, apiBase: string) {
  return image ? new URL(image, apiBase.replace(/\/api\/?$/, '')).href : undefined;
}

/** Calcula la foto completa antes de recortar: reducir el zoom revela contenido real. */
export function cityHeroGeometry(imageWidth: number, imageHeight: number, width: number, height: number, city: CityHeroConfig, mode: HeroViewport) {
  const zoom = (mode === 'mobile' ? city.heroMobileZoom : city.heroDesktopZoom) ?? 100;
  const x = (mode === 'mobile' ? city.heroMobileX : city.heroDesktopX) ?? 50;
  const y = (mode === 'mobile' ? city.heroMobileY : city.heroDesktopY) ?? 50;
  const cover = Math.max(width / imageWidth, height / imageHeight);
  const renderedWidth = imageWidth * cover * zoom / 100;
  const renderedHeight = imageHeight * cover * zoom / 100;
  return {
    width: renderedWidth, height: renderedHeight,
    left: (width - renderedWidth) * x / 100, top: (height - renderedHeight) * y / 100,
    canMoveX: Math.abs(width - renderedWidth) > 0.5,
    canMoveY: Math.abs(height - renderedHeight) > 0.5,
    fitZoom: Math.max(1, Math.floor(Math.min(width / imageWidth, height / imageHeight) / cover * 100)),
  };
}
