'use client';

import { useToastStore } from '@/lib/notify';
import { cn } from '@/lib/utils';

export function ToastHost() {
  const { message, kind, clear } = useToastStore();
  if (!message) return null;
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'fixed bottom-6 right-6 z-[60] flex max-w-sm items-start gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg',
        kind === 'error' ? 'bg-red-600' : 'bg-primary-700',
      )}
    >
      <span className="flex-1">{message}</span>
      <button type="button" onClick={clear} aria-label="×" className="text-white/80 hover:text-white">
        ×
      </button>
    </div>
  );
}
