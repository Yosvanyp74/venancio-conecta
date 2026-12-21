'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

// <img> que muestra una ficha de marca en lugar del texto alternativo cuando la foto no carga.
export function SafeImage({ src, alt, className }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-primary-50 text-primary-300 ${className ?? ''}`}
      >
        <ImageOff className="h-1/3 w-1/3 max-h-10 max-w-10" strokeWidth={1.5} aria-hidden="true" />
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}
