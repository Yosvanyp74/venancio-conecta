import type { Metadata } from 'next';
import { itemMetadata } from '@/lib/seo';

export const generateMetadata = ({ params }: { params: { id: string } }): Promise<Metadata> => itemMetadata('business', params.id);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
