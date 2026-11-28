// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0f172a',
};

export const metadata: Metadata = {
  title: 'Hycare — Sistem Survei Gedung Berbasis Lantai',
  description:
    'Hycare: Aplikasi Survey of Premises berbasis lantai, tabel interaktif, grafik analitik, dan export Excel/CSV oleh PT EcoCare Indo Pasifik Tbk.',
  other: {
    google: 'notranslate',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/hycare-icon.png', type: 'image/png' },
    ],
    apple: [
      { url: '/hycare-icon.png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" translate="no" className="notranslate">
      <body className={`${inter.className} bg-slate-50 text-slate-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}
