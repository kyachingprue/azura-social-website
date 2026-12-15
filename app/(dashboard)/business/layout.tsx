import {type ReactNode} from 'react';
import {Suspense} from 'react';
import {DashboardLayout} from '@/src/app/layouts/DashboardLayout';
import {requireRole} from '@/src/lib/auth-guards';
import {UserRole} from '@/src/types';

async function ProtectedBusinessLayout({children}: {children: ReactNode}) {
  await requireRole([UserRole.BUSINESS_ACCOUNT, UserRole.ADMIN]);
  return (
    <DashboardLayout
      role={UserRole.BUSINESS_ACCOUNT}
      sectionTitle="Business Workspace"
    >
      {children}
    </DashboardLayout>
  );
}

export default function BusinessLayout({children}: {children: ReactNode}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#050A17]" />
      }
    >
      <ProtectedBusinessLayout>{children}</ProtectedBusinessLayout>
    </Suspense>
  );
}
