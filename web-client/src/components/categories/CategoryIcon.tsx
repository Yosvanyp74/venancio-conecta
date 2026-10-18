'use client';

import Image from 'next/image';
import { getCategoryIconSource } from './categoryIconMap';

type CategoryIconProps = {
  iconName?: string | null;
  slug?: string | null;
  className?: string;
  alt?: string;
};

export function CategoryIcon({ iconName, slug, className, alt = '' }: CategoryIconProps) {
  const iconSrc = getCategoryIconSource(iconName, slug);
  const wrapperClassName = className ? `relative inline-block ${className}` : 'relative inline-block';

  return (
    <span className={wrapperClassName}>
      <Image src={iconSrc} alt={alt} fill sizes="100%" className="object-contain" />
    </span>
  );
}
