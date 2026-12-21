'use client';

import { useBusinessStore, useCurrentBusiness } from '@/lib/store/businessStore';
import { ToastHost } from '@/components/common/ToastHost';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { cn } from '@/lib/utils';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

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
      <ToastHost />
    </div>
  );
}
