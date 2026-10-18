import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  VERIFIED: 'bg-green-100 text-green-700',
  APPROVED: 'bg-green-100 text-green-700',
  RESOLVED: 'bg-green-100 text-green-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  PENDING_APPROVAL: 'bg-yellow-100 text-yellow-700',
  PENDING_VERIFICATION: 'bg-yellow-100 text-yellow-700',
  INACTIVE: 'bg-gray-100 text-gray-700',
  SUSPENDED: 'bg-red-100 text-red-700',
  BANNED: 'bg-red-100 text-red-700',
  REJECTED: 'bg-red-100 text-red-700',
  DRAFT: 'bg-gray-100 text-gray-600',
  SOLD: 'bg-primary-100 text-primary-700',
  DISMISSED: 'bg-gray-100 text-gray-600',
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const color = statusColors[status] || 'bg-gray-100 text-gray-700';
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', color, className)}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
