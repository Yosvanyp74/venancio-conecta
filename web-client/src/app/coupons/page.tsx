'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Tag } from 'lucide-react';
import { couponsApi } from '@/lib/api/coupons';
import { CouponCard } from '@/components/coupons/CouponCard';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import type { Coupon } from '@/types';
import { useTranslation } from 'react-i18next';

export default function CouponsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const { t } = useTranslation();

  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('q') || '';

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, any> = { page, limit: 12 };
      if (search) params.search = search;
      const res = await couponsApi.getAll(params);
      setCoupons(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setCoupons([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('common.coupons.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('common.coupons.subtitle')}</p>
      </div>

      {/* Search */}
      <div className="mt-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            defaultValue={search}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const p = new URLSearchParams(searchParams.toString());
                const val = (e.target as HTMLInputElement).value;
                if (val) p.set('q', val); else p.delete('q');
                p.delete('page');
                router.push(`/coupons?${p.toString()}`);
              }
            }}
            className="input-field pl-10"
            placeholder={t('common.coupons.searchPlaceholder')}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : loadFailed ? (
        <ErrorMessage onRetry={fetchCoupons} />
      ) : coupons.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('page', String(p));
                  router.push(`/coupons?${params.toString()}`);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Tag className="h-8 w-8 text-gray-400" />}
          title={t('common.coupons.emptyTitle')}
          description={t('common.coupons.emptyDescription')}
        />
      )}
    </div>
  );
}
