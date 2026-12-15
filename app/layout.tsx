import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {Suspense} from 'react';
import '@/src/index.css';
import {SITE_METADATA} from '@/src/app/metadata';
import {AppProviders} from '@/src/providers/AppProviders';

export const metadata: Metadata = {
  title: {
    default: SITE_METADATA.defaultTitle,
    template: `%s | ${SITE_METADATA.brandName}`,
  },
  description: SITE_METADATA.defaultDescription,
};

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-[#060D1B]" />}>
          <AppProviders>{children}</AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
