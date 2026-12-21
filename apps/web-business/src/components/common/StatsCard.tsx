import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  hint?: string;
  highlight?: boolean;
}

export function StatsCard({ title, value, icon, hint, highlight }: StatsCardProps) {
  return (
    <div className={cn('rounded-xl bg-white p-5 shadow-sm', highlight && 'ring-2 ring-accent-400')}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className="rounded-lg bg-primary-50 p-2 text-primary-600">{icon}</div>
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
