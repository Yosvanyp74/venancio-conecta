import type { Metadata } from 'next';
import { itemMetadata } from '@/lib/seo';

export const generateMetadata = ({ params }: { params: { slug: string } }): Promise<Metadata> => itemMetadata('category', params.slug);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
