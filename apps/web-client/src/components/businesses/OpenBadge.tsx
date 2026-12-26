'use client';

import { useTranslation } from 'react-i18next';
import { openStatusLabel } from '@/types';
import type { OpenStatus } from '@/types';

/** «Aberto · até 18:00». No sale si el negocio no publicó su horario. */
export function OpenBadge({ status }: { status?: OpenStatus | null }) {
  const { t } = useTranslation();
  const label = openStatusLabel(status, t);
  if (!label) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${status!.isOpen ? 'text-primary-700' : 'text-gray-500'}`}>
      <span className={`h-2 w-2 rounded-full ${status!.isOpen ? 'bg-primary-500' : 'bg-gray-400'}`} aria-hidden="true" />
      {label}
    </span>
  );
}
