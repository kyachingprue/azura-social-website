import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function PATCH() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  await prisma.notification.updateMany({
    where: {recipientId: session.user.id, isRead: false},
    data: {isRead: true},
  });
  return NextResponse.json({success: true});
}
