'use client';
import { useEffect, useRef, useState } from 'react';
import type { CityHeroConfig } from '../../../../../packages/types/cities';
import { cityHeroGeometry, type HeroViewport } from '../../../../../packages/brand/cityHero';

export function CityHeroPhoto({ src, city, mode, alt = '' }: { src: string; city: CityHeroConfig; mode: HeroViewport; alt?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [image, setImage] = useState({ src: '', width: 1, height: 1 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const geometry = cityHeroGeometry(image.width, image.height, size.width, size.height, city, mode);
  return <div ref={ref} className="absolute inset-0 overflow-hidden" aria-hidden={!alt || undefined}>
    <img src={src} alt={alt} onLoad={e => setImage({ src, width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
      style={{ position: 'absolute', maxWidth: 'none', width: geometry.width, height: geometry.height, left: geometry.left, top: geometry.top, visibility: image.src === src && size.width > 0 ? 'visible' : 'hidden' }} />
  </div>;
}
