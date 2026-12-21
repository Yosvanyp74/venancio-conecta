import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { formatNumber } from '@/lib/utils/format';

interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  change?: number;
  badge?: number;
  badgeLabel?: string;
  className?: string;
}

export function StatsCard({ title, value, icon, change, badge, badgeLabel, className }: StatsCardProps) {
  const { t } = useTranslation();
  return (
    <div className={cn('rounded-xl bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between">
        <div className="rounded-lg bg-primary-50 p-3">{icon}</div>
        {badge !== undefined && badge > 0 && (
          <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-700">
            {badge} {badgeLabel || 'pendientes'}
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="mt-1 text-3xl font-bold text-gray-900">{formatNumber(value)}</p>
      </div>
      {change !== undefined && (
        <div className="mt-2 flex items-center gap-1">
          <span className={cn('text-xs font-medium', change >= 0 ? 'text-green-600' : 'text-red-600')}>
            {change >= 0 ? '+' : ''}{change}%
          </span>
          <span className="text-xs text-gray-500">{t('web.admin.vsLastMonth')}</span>
        </div>
      )}
    </div>
  );
}
