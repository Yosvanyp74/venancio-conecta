'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Título de página con flecha a la página de la que cuelga. */
export function BackTitle({ title, href }: { title: string; href: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <Link href={href} className="text-gray-500 hover:text-gray-700" aria-label={t('common.actions.back')} title={t('common.actions.back')}>
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
    </div>
  );
}
