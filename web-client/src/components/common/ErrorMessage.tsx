'use client';

import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ErrorMessageProps {
  message?: string;
  onRetry?: () => void;
}

// Aviso de error visible con reintento; sustituye a los fallos silenciosos.
export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl bg-red-50 px-4 py-10 text-center"
    >
      <AlertCircle className="h-8 w-8 text-red-500" aria-hidden="true" />
      <p className="max-w-md text-sm text-gray-700">{message ?? t('web.common.loadError')}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary">
          {t('web.common.retry')}
        </button>
      )}
    </div>
  );
}
