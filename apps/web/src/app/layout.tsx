import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/vazirmatn';
import './globals.css';

export const metadata: Metadata = {
  title: 'وایب',
  description: 'امشب کجا بریم؟',
};

export const viewport: Viewport = {
  themeColor: '#0E1220',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
