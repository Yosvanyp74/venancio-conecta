'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '@/lib/api/notifications';
import { useAuthStore } from '@/lib/store/authStore';
import { formatRelativeDate } from '@/lib/utils/format';
import { notifyError } from '@/lib/notify';
import { noticeRoute } from '@/lib/noticeRoute';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import type { Notification } from '@/types';

export default function NotificationsPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, isInitialized } = useAuthStore();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await notificationsApi.getAll();
      setItems(Array.isArray(res) ? (res as unknown as Notification[]) : (res.data ?? []));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push('/login');
      return;
    }
    load();
  }, [user, isInitialized, router, load]);

  const markRead = async (n: Notification) => {
    if (!n.isRead) {
      try {
        await notificationsApi.markAsRead(n.id);
        setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, isRead: true } : i)));
      } catch (e) {
        notifyError('action', e);
      }
    }
    const route = noticeRoute(n);
    if (route) router.push(route);
  };

  const markAll = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    } catch (e) {
      notifyError('action', e);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">{t('web.notifications.title')}</h1>
        {items.some((i) => !i.isRead) && (
          <button onClick={markAll} className="text-sm font-medium text-primary-600 hover:text-primary-700">
            {t('web.notifications.markAll')}
          </button>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
        ) : failed ? (
          <ErrorMessage onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-8 w-8 text-gray-400" />}
            title={t('web.notifications.empty')}
            description={t('web.notifications.emptyHint')}
          />
        ) : (
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white shadow-sm">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => markRead(n)}
                  className={`flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-gray-50 ${n.isRead ? '' : 'bg-primary-50/60'}`}
                >
                  <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-primary-600'}`} />
                  <span className="flex-1">
                    <span className="block font-medium text-gray-900">{n.title}</span>
                    <span className="block text-sm text-gray-600">{n.message}</span>
                    <span className="mt-1 block text-xs text-gray-400">{formatRelativeDate(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
