import {type ReactNode} from 'react';
import {AuthProvider} from './AuthProvider';
import {QueryProvider} from './QueryProvider';
import {RealtimeProvider} from './RealtimeProvider';
import {ReduxProvider} from './ReduxProvider';
import {SessionSync} from './SessionSync';
import {ThemeProvider} from './ThemeProvider';

export function AppProviders({children}: {children: ReactNode}) {
  return (
    <AuthProvider>
      <ReduxProvider>
        <SessionSync />
        <QueryProvider>
          <ThemeProvider>{children}</ThemeProvider>
          <RealtimeProvider />
        </QueryProvider>
      </ReduxProvider>
    </AuthProvider>
  );
}
