'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** Cabecera o pie de la web. No salen en `/pay`, que se abre dentro de la app móvil. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return usePathname().startsWith('/pay/') ? null : <>{children}</>;
}
