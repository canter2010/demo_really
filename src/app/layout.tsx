import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { getSiteOrigin, site } from '@/config/site';
import './globals.css';
import './entry.css';

const montserrat = localFont({
  src: '../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-montserrat',
  display: 'swap',
});

const playfair = localFont({
  src: '../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2',
  weight: '400 900',
  variable: '--font-playfair',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

const origin = getSiteOrigin();

export const metadata: Metadata = {
  metadataBase: origin,
  alternates: origin ? { canonical: '/' } : undefined,
  openGraph: {
    type: 'website',
    locale: 'es_BO',
    siteName: site.name,
    title: site.name,
    description: site.description,
    url: origin,
    images: origin ? [{ url: '/images/hero/editorial.webp', alt: 'Really Style Studio' }] : undefined,
  },
  title: site.name,
  description: site.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={site.locale} data-theme="dark" suppressHydrationWarning>
      <body className={`${montserrat.variable} ${playfair.variable}`}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
