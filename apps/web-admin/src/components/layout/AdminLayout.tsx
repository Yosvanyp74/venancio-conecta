'use client';

import { usePathname } from 'next/navigation';
import { useAdminStore } from '@/lib/store/adminStore';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ToastHost } from '@/components/common/ToastHost';
import { cn } from '@/lib/utils';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { sidebarOpen } = useAdminStore();
  const pathname = usePathname();

  if (pathname === '/login' || pathname === '/') return <>{children}</>;

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className={cn('transition-all duration-300', sidebarOpen ? 'ml-64' : 'ml-20')}>
        <Header />
        <main className="p-6">{children}</main>
      </div>
      <ToastHost />
    </div>
  );
}
