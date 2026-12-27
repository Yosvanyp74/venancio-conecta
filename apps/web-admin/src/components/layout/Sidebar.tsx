'use client';

import Link from 'next/link';
import type { KeyboardEvent } from 'react';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Building2, ShoppingBag, Calendar, Briefcase,
  Ticket, Star, Flag, FolderTree, Settings, Shield, ChevronLeft, ChevronRight,
  BarChart3, Receipt, MapPinned, Bus, Coins, CreditCard, Megaphone,
} from 'lucide-react';
import { useAdminStore } from '@/lib/store/adminStore';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const navItems = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'users', href: '/users', icon: Users },
  { key: 'businesses', href: '/businesses', icon: Building2 },
  { key: 'listings', href: '/listings', icon: ShoppingBag },
  { key: 'events', href: '/events', icon: Calendar },
  { key: 'jobs', href: '/jobs', icon: Briefcase },
  { key: 'coupons', href: '/coupons', icon: Ticket },
  { key: 'orders', href: '/orders', icon: Receipt },
  { key: 'reviews', href: '/reviews', icon: Star },
  { key: 'reports', href: '/reports', icon: Flag },
  { key: 'categories', href: '/categories', icon: FolderTree },
  { key: 'cities', href: '/cities', icon: MapPinned },
  { key: 'utilities', href: '/utilities', icon: Bus },
  { key: 'analytics', href: '/analytics', icon: BarChart3 },
  { key: 'ads', href: '/ads', icon: Megaphone },
  { key: 'payments', href: '/payments', icon: CreditCard },
  { key: 'monetization', href: '/monetization', icon: Coins },
  { key: 'settings', href: '/settings', icon: Settings },
  { key: 'team', href: '/team', icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar } = useAdminStore();
  const { t } = useTranslation();

  const navigateWithArrows = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]'));
    const current = links.indexOf(event.target as HTMLAnchorElement);
    if (current < 0) return;
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? links.length - 1
      : Math.max(0, Math.min(links.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
    event.preventDefault();
    const link = links[next];
    link.focus({ preventScroll: true });
    // Scroll only this navigation pane, never the dashboard content.
    const nav = event.currentTarget;
    const navBounds = nav.getBoundingClientRect();
    const linkBounds = link.getBoundingClientRect();
    if (linkBounds.top < navBounds.top) nav.scrollTop += linkBounds.top - navBounds.top;
    else if (linkBounds.bottom > navBounds.bottom) nav.scrollTop += linkBounds.bottom - navBounds.bottom;
  };

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col bg-sidebar text-white transition-all duration-300',
        sidebarOpen ? 'w-64' : 'w-20',
      )}
    >
      {/* Logo */}
      <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-white/10 px-4">
        {sidebarOpen && (
          <Link href="/dashboard" className="text-lg font-bold">
            <span className="text-primary-400">{t('common.appName')}</span>
            <span className="text-accent-400"> {t('common.adminLabel')}</span>
          </Link>
        )}
        <button
          aria-label={t('common.actions.openMenu')}
          onClick={toggleSidebar}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-sidebar-hover hover:text-white"
        >
          {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label={t('common.adminLabel')} onKeyDown={navigateWithArrows} className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const label = t(`navigation.adminNav.${item.key}`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-400',
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-300 hover:bg-sidebar-hover hover:text-white',
              )}
              title={!sidebarOpen ? label : undefined}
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
