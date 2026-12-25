'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { VerifyEmail } from '@/components/auth/VerifyEmail';
import { useRequireLogin } from '@/lib/useRequireLogin';

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useRequireLogin();
  const nothingToDo = !!user && (user.emailVerification ?? 'none') === 'none';

  // Al confirmar (o si ya lo estaba) no queda nada que hacer aquí.
  useEffect(() => {
    if (nothingToDo) router.replace('/');
  }, [nothingToDo, router]);

  if (!user || nothingToDo) return null;
  return (
    <>
      <VerifyEmail />
      <Link href="/" className="mt-6 block text-center text-sm text-gray-500 hover:text-gray-700">{t('mobile.verifyEmail.later')}</Link>
    </>
  );
}
