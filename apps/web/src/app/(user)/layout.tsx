import type { ReactNode } from 'react';
import { SignupNudge } from '@/components/SignupNudge';
import { TabBar } from '@/components/TabBar';

export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-lg px-4 pb-28">{children}</main>
      <SignupNudge />
      <TabBar />
    </>
  );
}
