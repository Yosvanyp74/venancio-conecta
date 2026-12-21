'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useBusinessStore, useCurrentBusiness } from '@/lib/store/businessStore';
import { useOrdersRealtime } from '@/lib/realtime';
import { ToastHost } from '@/components/common/ToastHost';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { cn } from '@/lib/utils';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

/** Mantiene al día pedidos y resumen cuando el servidor avisa de un cambio. */
function RealtimeSync() {
  const business = useCurrentBusiness();
  const queryClient = useQueryClient();
  useOrdersRealtime(() => {
    if (!business) return;
    queryClient.invalidateQueries({ queryKey: ['orders', business.id] });
    queryClient.invalidateQueries({ queryKey: ['summary', business.id] });
  }, business?.id);
  return null;
}

export function BusinessLayout({ children }: { children: React.ReactNode }) {
  const sidebarOpen = useBusinessStore((s) => s.sidebarOpen);
  const business = useCurrentBusiness();

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className={cn('transition-all duration-300', sidebarOpen ? 'ml-64' : 'ml-20')}>
        <Header />
        <main className="p-6">{business ? children : <LoadingSpinner size="lg" className="py-20" />}</main>
      </div>
      <RealtimeSync />
      <ToastHost />
    </div>
  );
}
