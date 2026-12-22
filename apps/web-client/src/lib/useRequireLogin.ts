'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/authStore';

/** Páginas que necesitan cuenta: sin sesión lleva al acceso y vuelve aquí al entrar. `null` mientras tanto. */
export function useRequireLogin() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isInitialized } = useAuthStore();
  useEffect(() => {
    if (isInitialized && !user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [isInitialized, user, router, pathname]);
  return user;
}
