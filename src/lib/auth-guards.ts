import {notFound, redirect} from 'next/navigation';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {UserRole} from '@/src/types';

const roleMap = {
  NORMAL_USER: UserRole.NORMAL_USER,
  BUSINESS_ACCOUNT: UserRole.BUSINESS_ACCOUNT,
  MODERATOR: UserRole.MODERATOR,
  ADMIN: UserRole.ADMIN,
} as const;

export async function requireRole(allowedRoles: UserRole[]) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  const account = await prisma.user.findUnique({
    where: {id: session.user.id},
    select: {role: true},
  });
  const role = account ? roleMap[account.role] : UserRole.NORMAL_USER;
  if (!allowedRoles.includes(role)) {
    notFound();
  }

  return session;
}
