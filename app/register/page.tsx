import {Suspense} from 'react';
import {RegisterPage} from '@/src/features/auth/register/RegisterPage';

export default function RegisterRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#060D1B]" />
      }
    >
      <RegisterPage />
    </Suspense>
  );
}
