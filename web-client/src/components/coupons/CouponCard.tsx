import Link from 'next/link';
import { Tag, Clock, Store } from 'lucide-react';
import { formatDate } from '@/lib/utils/format';
import type { Coupon } from '@/types';

interface CouponCardProps {
  coupon: Coupon;
}

export function CouponCard({ coupon }: CouponCardProps) {
  const isExpired = coupon.endDate ? new Date(coupon.endDate) < new Date() : false;

  return (
    <div className={`relative overflow-hidden rounded-xl border-2 border-dashed ${
      isExpired ? 'border-gray-200 opacity-60' : 'border-accent-300 bg-gradient-to-br from-accent-50 to-white'
    }`}>
      <div className="p-5">
        {/* Discount Badge */}
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-500 px-3 py-1 text-sm font-bold text-white">
              <Tag className="h-3.5 w-3.5" />
              {coupon.type === 'PERCENTAGE'
                ? `${coupon.value}% OFF`
                : `RD$${coupon.value} OFF`}
            </span>
          </div>
          {isExpired && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
              Expirado
            </span>
          )}
        </div>

        {/* Title & Description */}
        <h3 className="mt-3 text-lg font-semibold text-gray-900">{coupon.title}</h3>
        {coupon.description && (
          <p className="mt-1 text-sm text-gray-500 line-clamp-2">{coupon.description}</p>
        )}

        {/* Code */}
        {coupon.code && (
          <div className="mt-3">
            <div className="inline-flex items-center rounded-lg border border-dashed border-gray-300 bg-white px-4 py-2">
              <span className="font-mono text-lg font-bold tracking-wider text-primary-600">
                {coupon.code}
              </span>
            </div>
          </div>
        )}

        {/* Meta */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-gray-500">
          {coupon.business && (
            <Link
              href={`/businesses/${coupon.business.id}`}
              className="flex items-center gap-1 hover:text-primary-600"
            >
              <Store className="h-3.5 w-3.5" />
              {coupon.business.name}
            </Link>
          )}
          {coupon.endDate && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Vence: {formatDate(coupon.endDate)}
            </span>
          )}
          {coupon.maxUses && (
            <span>
              {coupon.currentUses}/{coupon.maxUses} usados
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
