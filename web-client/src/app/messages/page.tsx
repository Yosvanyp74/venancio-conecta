'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { MessageCircle, User, Search } from 'lucide-react';
import { messagesApi } from '@/lib/api/messages';
import { useAuthStore } from '@/lib/store/authStore';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { formatRelativeDate } from '@/lib/utils/format';
import type { Conversation } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function MessagesPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { t } = useTranslation();

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push('/login');
      return;
    }
    messagesApi
      .getConversations()
      .then((data) => setConversations(data || []))
      .catch((e) => notifyError('load', e))
      .finally(() => setLoading(false));
  }, [user, isInitialized, router]);

  const filtered = searchQuery
    ? conversations.filter((c) =>
        c.otherUser?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.otherUser?.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : conversations;

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">{t('common.messages.title')}</h1>

      {conversations.length > 0 && (
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10"
            placeholder={t('common.messages.searchPlaceholder')}
          />
        </div>
      )}

      <div className="mt-6 space-y-1">
        {filtered.length > 0 ? (
          filtered.map((conv) => (
            <Link
              key={conv.id || conv.otherUser?.id}
              href={`/messages/${conv.otherUser?.id}`}
              className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-gray-100"
            >
              <div className="relative flex-shrink-0">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-primary-100">
                  {conv.otherUser?.avatar ? (
                    <Image
                      src={conv.otherUser.avatar}
                      alt=""
                      width={48}
                      height={48}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6 text-primary-600" />
                  )}
                </div>
                {conv.unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-500 text-[10px] font-bold text-white">
                    {conv.unreadCount}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className={`truncate text-sm ${conv.unreadCount > 0 ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                    {conv.otherUser?.firstName} {conv.otherUser?.lastName}
                  </p>
                  {conv.lastMessageDate && (
                    <span className="ml-2 text-xs text-gray-400">
                      {formatRelativeDate(conv.lastMessageDate)}
                    </span>
                  )}
                </div>
                {conv.lastMessage && (
                  <p className={`truncate text-sm ${conv.unreadCount > 0 ? 'text-gray-700' : 'text-gray-500'}`}>
                    {conv.lastMessage}
                  </p>
                )}
              </div>
            </Link>
          ))
        ) : (
          <EmptyState
            icon={<MessageCircle className="h-8 w-8 text-gray-400" />}
            title={t('common.messages.emptyTitle')}
            description={t('common.messages.emptyDescription')}
          />
        )}
      </div>
    </div>
  );
}
