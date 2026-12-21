import {
  BedDouble,
  Briefcase,
  Car,
  Dumbbell,
  FolderTree,
  Home,
  MoreHorizontal,
  PawPrint,
  Shirt,
  Smartphone,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

// La base guarda nombres de Ionicons (los usa la app móvil); aquí se traducen a lucide.
const ICONS: Record<string, LucideIcon> = {
  car: Car,
  home: Home,
  'phone-portrait-outline': Smartphone,
  'bed-outline': BedDouble,
  shirt: Shirt,
  'construct-outline': Wrench,
  briefcase: Briefcase,
  'paw-outline': PawPrint,
  'barbell-outline': Dumbbell,
  'ellipsis-horizontal-outline': MoreHorizontal,
};

// Nombre de icono conocido → icono de línea; emoji (texto corto sin letras ASCII) → tal cual;
// cualquier otro texto → carpeta genérica, para no mostrar nombres técnicos crudos.
export function CategoryIcon({ icon, className = 'h-5 w-5' }: { icon?: string | null; className?: string }) {
  const value = (icon || '').trim();
  const Known = ICONS[value];
  if (Known) return <Known className={className} aria-hidden />;
  if (value && !/[a-z]/i.test(value) && value.length <= 8) return <span aria-hidden>{value}</span>;
  return <FolderTree className={className} aria-hidden />;
}
