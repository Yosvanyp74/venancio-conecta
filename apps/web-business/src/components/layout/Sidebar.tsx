'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Gem,
  Megaphone,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Ticket,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useAds, usePlan } from '@/lib/usePlan';
import { cn } from '@/lib/utils';

const navItems = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'orders', href: '/orders', icon: Receipt },
  { key: 'products', href: '/products', icon: Package },
  { key: 'coupons', href: '/coupons', icon: Ticket },
  { key: 'jobs', href: '/jobs', icon: Briefcase },
  { key: 'events', href: '/events', icon: CalendarDays },
  { key: 'settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar } = useBusinessStore();
  const { t } = useTranslation();
  const plan = usePlan().data;
  const ads = useAds().data;
  // Lo que está apagado no se enseña.
  const items = [
    ...navItems,
    ...(ads?.enabled ? [{ key: 'ads', href: '/ads', icon: Megaphone }] : []),
    ...(plan?.enabled ? [{ key: 'plan', href: '/plan', icon: Gem }] : []),
  ];

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-sidebar text-white transition-all duration-300',
        sidebarOpen ? 'w-64' : 'w-20',
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        {sidebarOpen && (
          <Link href="/dashboard" className="text-lg font-bold">
            <span className="text-primary-400">{t('common.appName')}</span>
            <span className="block text-xs font-medium text-accent-400">{t('marketplace.merchant.panelLabel')}</span>
          </Link>
        )}
        <button
          onClick={toggleSidebar}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-sidebar-hover hover:text-white"
          aria-label={t('common.actions.openMenu')}
        >
          {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </button>
      </div>
      <nav className="mt-4 space-y-1 px-3">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const label = t(`marketplace.merchant.nav.${item.key}`);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={!sidebarOpen ? label : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active ? 'bg-primary-600 text-white' : 'text-gray-300 hover:bg-sidebar-hover hover:text-white',
              )}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
