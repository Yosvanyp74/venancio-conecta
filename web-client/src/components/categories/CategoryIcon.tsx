'use client';

import {
  Briefcase,
  Car,
  Dumbbell,
  Home,
  MoreHorizontal,
  PawPrint,
  Shirt,
  Smartphone,
  Sofa,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  car: Car,
  home: Home,
  smartphone: Smartphone,
  sofa: Sofa,
  shirt: Shirt,
  wrench: Wrench,
  briefcase: Briefcase,
  'paw-print': PawPrint,
  dumbbell: Dumbbell,
  'more-horizontal': MoreHorizontal,
} as const;

type IconKey = keyof typeof ICON_MAP;

type CategoryIconProps = {
  iconName?: string | null;
  className?: string;
};

export function CategoryIcon({ iconName, className }: CategoryIconProps) {
  if (!iconName) return null;
  const key = iconName.toLowerCase() as IconKey;
  const Icon = ICON_MAP[key];

  if (!Icon) return null;

  return <Icon className={className} />;
}
