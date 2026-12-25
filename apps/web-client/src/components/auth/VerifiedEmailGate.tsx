'use client';

import { useAuthStore } from '@/lib/store/authStore';
import { VerifyEmail } from './VerifyEmail';

/** Antes de publicar hay que confirmar el correo (si el servidor puede enviarlos). */
export function VerifiedEmailGate({ children }: { children: React.ReactNode }) {
  const required = useAuthStore((s) => s.user?.emailVerification === 'required');
  if (!required) return <>{children}</>;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <VerifyEmail gate />
    </div>
  );
}
