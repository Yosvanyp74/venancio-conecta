import { Store, ShoppingBag, Wrench, Megaphone, Briefcase, Cross } from 'lucide-react';

/** La misma navegación principal en móvil y escritorio. */
export const HOME_ACCESS = [
  { key: 'businesses', icon: Store, emoji: '🏪', href: '/businesses' },
  { key: 'shopping', icon: ShoppingBag, emoji: '🛍️', href: '/shopping' },
  { key: 'services', icon: Wrench, emoji: '🔧', href: '/shopping?kind=SERVICE' },
  { key: 'classifieds', icon: Megaphone, emoji: '📣', href: '/listings' },
  { key: 'jobs', icon: Briefcase, emoji: '💼', href: '/jobs' },
  { key: 'useful', icon: Cross, emoji: '✚', href: '/utilities' },
] as const;

/** Cambiar el valor por defecto a emoji permite comparar ambos estilos en las dos vistas. */
export function HomeAccessIcon({ item, style = 'line' }: { item: (typeof HOME_ACCESS)[number]; style?: 'line' | 'emoji' }) {
  const Icon = item.icon;
  return <span className="portal-access-icon" aria-hidden="true">{style === 'emoji' ? item.emoji : <Icon strokeWidth={2} />}</span>;
}
