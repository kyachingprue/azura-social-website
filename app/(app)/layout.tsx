import {type ReactNode} from 'react';
import {Suspense} from 'react';
import {SocialLayout} from '@/src/app/layouts/SocialLayout';

export default function AppRouteLayout({children}: {children: ReactNode}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#060D1B]" />
      }
    >
      <SocialLayout>{children}</SocialLayout>
    </Suspense>
  );
}
