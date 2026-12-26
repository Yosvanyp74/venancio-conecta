'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store/authStore';
import {
  Search,
  Bell,
  MessageSquare,
  User,
  Menu,
  X,
  LogOut,
  Plus,
  Heart,
  Briefcase,
  Store,
  ShoppingCart,
  Receipt,
  Cross,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { notificationsApi } from '@/lib/api/notifications';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { cartCount, useCartStore } from '@/lib/store/cartStore';

export function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // El carrito se persiste en localStorage: se cuenta solo tras montar para evitar desajustes de hidratación
  const cartItems = useCartStore((s) => s.items);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const itemsInCart = mounted ? cartCount(cartItems) : 0;
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const [unread, setUnread] = useState(0);

  // El contador se refresca al navegar; si falla, simplemente no se muestra.
  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    notificationsApi
      .getUnread()
      .then((r) => setUnread(r.unreadCount ?? 0))
      .catch(() => setUnread(0));
  }, [isAuthenticated, pathname]);
  const { t } = useTranslation();

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Image src="/logo.svg" alt="" width={32} height={32} priority />
            <span className="text-xl font-bold text-gray-900">
              {t('common.appName')}
            </span>
          </Link>

          {/* Search Bar - Desktop (en la portada ya hay uno grande en el héroe) */}
          {isHome ? (
            <div className="hidden md:block flex-1" />
          ) : (
            <div className="hidden md:flex flex-1 max-w-lg mx-8">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder={t('common.header.searchPlaceholder')}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                  onFocus={() => router.push('/search')}
                />
              </div>
            </div>
          )}

          {/* Actions - Desktop */}
          <div className="hidden md:flex items-center space-x-4">
            {itemsInCart > 0 && (
              <Link href="/cart" className="relative text-gray-600 hover:text-gray-900" aria-label={t('marketplace.cart.title')}>
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">
                  {itemsInCart > 9 ? '9+' : itemsInCart}
                </span>
              </Link>
            )}
            {isAuthenticated ? (
              <>
                <Link
                  href="/listings/create"
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  {t('common.actions.publish')}
                </Link>
                <Link href="/messages" className="relative text-gray-600 hover:text-gray-900">
                  <MessageSquare className="h-5 w-5" />
                </Link>
                <Link
                  href="/notifications"
                  className="relative text-gray-600 hover:text-gray-900"
                  aria-label={t('web.notifications.title')}
                >
                  <Bell className="h-5 w-5" />
                  {unread > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </Link>
                <LanguageSwitcher />
                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                    className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
                  >
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      {user?.avatar ? (
                        <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <User className="h-4 w-4 text-primary-600" />
                      )}
                    </div>
                  </button>
                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      <Link
                        href="/profile"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => setProfileMenuOpen(false)}
                      >
                        <User className="h-4 w-4 mr-2" /> {t('users.myProfile')}
                      </Link>
                      <Link
                        href="/profile/listings"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => setProfileMenuOpen(false)}
                      >
                        <Store className="h-4 w-4 mr-2" /> {t('users.myListings')}
                      </Link>
                      <Link
                        href="/profile/favorites"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => setProfileMenuOpen(false)}
                      >
                        <Heart className="h-4 w-4 mr-2" /> {t('users.favorites')}
                      </Link>
                      <Link
                        href="/orders"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => setProfileMenuOpen(false)}
                      >
                        <Receipt className="h-4 w-4 mr-2" /> {t('marketplace.myOrders.title')}
                      </Link>
                      <hr className="my-1" />
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4 mr-2" /> {t('auth.logout')}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  href="/login"
                  className="text-gray-600 hover:text-gray-900 text-sm font-medium"
                >
                  {t('auth.login')}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition"
                >
                  {t('auth.register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-gray-600"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4 space-y-3">
            {/* Mobile Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={t('common.header.mobileSearchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                onFocus={() => {
                  setMobileMenuOpen(false);
                  router.push('/search');
                }}
              />
            </div>

            <nav className="space-y-1">
              <Link href="/listings" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                <Store className="h-4 w-4 mr-3" /> {t('navigation.listings')}
              </Link>
              <Link href="/businesses" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                <Briefcase className="h-4 w-4 mr-3" /> {t('navigation.businesses')}
              </Link>
              <Link href="/events" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                <Bell className="h-4 w-4 mr-3" /> {t('navigation.events')}
              </Link>
              <Link href="/jobs" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                <Briefcase className="h-4 w-4 mr-3" /> {t('navigation.jobs')}
              </Link>
              <Link href="/utilities" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                <Cross className="h-4 w-4 mr-3" /> {t('common.footer.links.utilities')}
              </Link>
            </nav>

            {isAuthenticated ? (
              <div className="border-t pt-3 space-y-1">
                <Link href="/profile" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                  <User className="h-4 w-4 mr-3" /> {t('users.myProfile')}
                </Link>
                <Link href="/orders" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                  <Receipt className="h-4 w-4 mr-2" /> {t('marketplace.myOrders.title')}
                </Link>
                {itemsInCart > 0 && (
                  <Link href="/cart" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                    <ShoppingCart className="h-4 w-4 mr-2" /> {t('marketplace.cart.title')} ({itemsInCart})
                  </Link>
                )}
                <Link href="/messages" className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                  <MessageSquare className="h-4 w-4 mr-3" /> {t('navigation.messages')}
                </Link>
                <div className="px-3">
                  <LanguageSwitcher />
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <LogOut className="h-4 w-4 mr-3" /> {t('auth.logout')}
                </button>
              </div>
            ) : (
              <div className="border-t pt-3 flex space-x-3">
                <Link href="/login" className="flex-1 text-center py-2 border border-gray-300 rounded-lg text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>
                  {t('auth.login')}
                </Link>
                <Link href="/register" className="flex-1 text-center py-2 bg-primary-600 text-white rounded-lg text-sm font-medium" onClick={() => setMobileMenuOpen(false)}>
                  {t('auth.register')}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
