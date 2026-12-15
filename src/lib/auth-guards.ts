import {notFound, redirect} from 'next/navigation';
import {auth} from '@/src/lib/auth';
import {UserRole} from '@/src/types';

export async function requireRole(allowedRoles: UserRole[]) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  const role = session.user.role ?? UserRole.NORMAL_USER;
  if (!allowedRoles.includes(role)) {
    notFound();
  }

  return session;
}
