import {type ReactNode} from 'react';
import {Suspense} from 'react';
import {DashboardLayout} from '@/src/app/layouts/DashboardLayout';
import {requireRole} from '@/src/lib/auth-guards';
import {UserRole} from '@/src/types';

async function ProtectedModeratorLayout({children}: {children: ReactNode}) {
  await requireRole([UserRole.MODERATOR, UserRole.ADMIN]);
  return (
    <DashboardLayout role={UserRole.MODERATOR} sectionTitle="Trust & Safety">
      {children}
    </DashboardLayout>
  );
}

export default function ModeratorLayout({children}: {children: ReactNode}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#050A17]" />
      }
    >
      <ProtectedModeratorLayout>{children}</ProtectedModeratorLayout>
    </Suspense>
  );
}
