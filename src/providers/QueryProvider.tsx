'use client';

import {QueryClientProvider} from '@tanstack/react-query';
import {type ReactNode} from 'react';
import {appQueryClient} from '@/src/lib/queryClient';

export function QueryProvider({children}: {children: ReactNode}) {
  return <QueryClientProvider client={appQueryClient}>{children}</QueryClientProvider>;
}
