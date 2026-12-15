import {Suspense} from 'react';
import {LoginPage} from '@/src/features/auth/login/LoginPage';

export default function LoginRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#060D1B]" />
      }
    >
      <LoginPage />
    </Suspense>
  );
}
