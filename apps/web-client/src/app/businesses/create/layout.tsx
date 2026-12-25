import { VerifiedEmailGate } from '@/components/auth/VerifiedEmailGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <VerifiedEmailGate>{children}</VerifiedEmailGate>;
}
