import Link from 'next/link';
import Image from 'next/image';
import { brand } from '../../../../../packages/brand/tokens';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <Image src="/logo.svg" alt="" width={56} height={56} priority />
            <span className="font-heading text-2xl font-bold text-primary-800">{brand.name}</span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
