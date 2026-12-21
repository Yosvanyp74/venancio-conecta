'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Store, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useBusinessStore } from '@/lib/store/businessStore';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export function Header() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, businesses, businessId, selectBusiness, logout } = useBusinessStore();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="flex items-center gap-2 text-sm text-gray-700">
        <Store className="h-4 w-4 text-primary-600" />
        {businesses.length > 1 ? (
          <select
            value={businessId ?? ''}
            onChange={(e) => selectBusiness(e.target.value)}
            className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
            aria-label={t('marketplace.merchant.switchBusiness')}
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="font-medium">{businesses[0]?.name}</span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <LanguageSwitcher />
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100">
            <User className="h-4 w-4 text-primary-600" />
          </div>
          <p className="hidden text-sm font-medium text-gray-900 sm:block">
            {user?.firstName} {user?.lastName}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
          title={t('auth.logout')}
          aria-label={t('auth.logout')}
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
