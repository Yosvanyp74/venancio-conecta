'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Send, User } from 'lucide-react';
import { usersApi } from '@/lib/api/users';
import { messagesApi } from '@/lib/api/messages';
import { useAuthStore } from '@/lib/store/authStore';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { formatRelativeDate } from '@/lib/utils/format';
import type { Message } from '@/types';
import { useTranslation } from 'react-i18next';
import { notifyError } from '@/lib/notify';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<{ firstName: string; lastName: string; avatar?: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const receiverId = params.userId as string;

  const pollFailed = useRef(false);

  const fetchMessages = useCallback(async () => {
    try {
      const data = await messagesApi.getConversation(receiverId);
      setMessages(data || []);
      // Derive otherUser from message sender info
      const otherMsg = data.find((m: Message) => m.senderId !== user?.id && m.sender);
      if (otherMsg?.sender) {
        setOtherUser({ firstName: otherMsg.sender.firstName, lastName: otherMsg.sender.lastName, avatar: otherMsg.sender.avatar ?? undefined });
      }
      pollFailed.current = false;
    } catch (e) {
      // El sondeo corre cada 5 s: avisamos solo la primera vez que falla.
      if (!pollFailed.current) notifyError('load', e);
      pollFailed.current = true;
    }
    setLoading(false);
  }, [receiverId, user?.id]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      router.push(`/login?redirect=/messages/${receiverId}`);
      return;
    }
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [user, isInitialized, router, fetchMessages]);

  // En una conversación nueva aún no hay mensajes de los que sacar el nombre.
  useEffect(() => {
    if (!user) return;
    usersApi
      .getById(receiverId)
      .then((p) => setOtherUser((current) => current ?? { firstName: p.firstName, lastName: p.lastName, avatar: p.avatar ?? undefined }))
      .catch((e) => console.error(e));
  }, [receiverId, user]);

  useEffect(() => {
    // Solo desplaza la lista; scrollIntoView movía también toda la página.
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const msg = await messagesApi.send({
        receiverId,
        content: newMessage.trim(),
      });
      setMessages((prev) => [...prev, msg]);
      setNewMessage('');
    } catch (e) {
      notifyError('action', e);
    }
    setSending(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="flex h-[calc(100dvh_-_var(--header-height)_-_var(--mobile-nav-height))] flex-col">
      {/* Chat Header */}
      <div className="border-b bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button
            onClick={() => router.push('/messages')}
            className="text-gray-500 hover:text-gray-700"
            aria-label={t('common.actions.back')}
            title={t('common.actions.back')}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary-100">
            {otherUser?.avatar ? (
              <Image src={otherUser.avatar} alt="" width={40} height={40} className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <User className="h-5 w-5 text-primary-600" />
            )}
          </div>
          <div>
            <p className="font-medium text-gray-900">
              <Link href={`/users/${receiverId}`} className="hover:text-primary-600">
                {otherUser ? `${otherUser.firstName} ${otherUser.lastName}` : 'Chat'}
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          {messages.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-400">
              {t('common.messages.startConversation')}
            </p>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.senderId === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                      isOwn
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className={`mt-1 text-[10px] ${isOwn ? 'text-primary-200' : 'text-gray-400'}`}>
                      {formatRelativeDate(msg.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t bg-white px-4 py-3">
        <form onSubmit={handleSend} className="mx-auto flex max-w-3xl items-center gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={t('common.messages.messagePlaceholder')}
            className="input-field flex-1"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="btn-primary p-2.5"
            aria-label={t('common.actions.submit')}
            title={t('common.actions.submit')}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
