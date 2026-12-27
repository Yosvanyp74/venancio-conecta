'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reportsApi } from '@/lib/api/reports';
import { notifyReason, notifySuccess, useToastStore } from '@/lib/notify';
import { REPORT_REASONS, type ReportType } from '@/types';

type Props = { onClose: () => void } & ({ jobId: string; listingId?: never } | { listingId: string; jobId?: never });

/** Denunciar un empleo o un anuncio: motivo y, si se quiere, un comentario. Lo revisa el equipo en el panel. */
export function ReportDialog({ jobId, listingId, onClose }: Props) {
  const { t } = useTranslation();
  const [type, setType] = useState<ReportType | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!type) return;
    setSending(true);
    try {
      await reportsApi.create({ type, reason: t(`mobile.report.types.${type}`), description: comment.trim() || undefined, jobId, listingId });
      notifySuccess(`${t('mobile.report.sentTitle')}. ${t('mobile.report.sent')}`);
      onClose();
    } catch (error: any) {
      if (error?.response?.status === 409) useToastStore.getState().show(t('mobile.report.already'));
      else notifyReason(error);
      setSending(false);
    }
  };

  const title = t(listingId ? 'mobile.report.listingTitle' : 'mobile.report.title');
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 text-sm shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={send}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label={t('common.actions.close')} autoFocus>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3">
          {REPORT_REASONS.map((option) => (
            <label key={option} className="flex cursor-pointer items-center gap-3 py-2 text-gray-800">
              <input type="radio" name="reason" checked={type === option} onChange={() => setType(option)} />
              {t(`mobile.report.types.${option}`)}
            </label>
          ))}
        </div>
        <label className="mt-3 block font-medium text-gray-700">
          {t('mobile.report.comment')}
          <textarea
            className="mt-1 w-full rounded-lg border border-gray-300 p-3 font-normal focus:outline-none focus:ring-2 focus:ring-primary-500"
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
        <button type="submit" className="btn-primary mt-4 w-full" disabled={!type || sending}>
          {t('common.actions.submit')}
        </button>
      </form>
    </div>
  );
}
