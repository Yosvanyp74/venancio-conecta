'use client';

import { getCategoryLineIcon } from './categoryLineIcons';

type CategoryIconProps = {
  iconName?: string | null;
  slug?: string | null;
  className?: string;
};

// Ficha redondeada con icono de línea en verde Erva; el tamaño lo da `className` (p. ej. "h-10 w-10").
export function CategoryIcon({ iconName, slug, className }: CategoryIconProps) {
  const Icon = getCategoryLineIcon(iconName, slug);
  return (
    <span
      className={`inline-flex items-center justify-center rounded-2xl bg-primary-50 text-primary-600 ${className ?? ''}`}
    >
      <Icon className="h-[55%] w-[55%]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
