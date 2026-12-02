'use client';
import { ToastProvider } from '@vybe/ui';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth';
import { FlagsProvider } from '@/lib/flags';
import { SavedProvider } from '@/lib/saved';
import { ServiceWorker } from './ServiceWorker';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <FlagsProvider>
          <SavedProvider>
            {children}
            <ServiceWorker />
          </SavedProvider>
        </FlagsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
