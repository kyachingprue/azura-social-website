import {type ReactNode} from 'react';
import {SocialLayout} from '@/src/app/layouts/SocialLayout';

export default function DashboardLayout({children}: {children: ReactNode}) {
  return <SocialLayout>{children}</SocialLayout>;
}
