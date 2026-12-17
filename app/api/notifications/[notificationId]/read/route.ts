import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function PATCH(_request: Request, context: {params: Promise<{notificationId: string}>}) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {notificationId} = await context.params;
  const updated = await prisma.notification.updateMany({
    where: {id: notificationId, recipientId: session.user.id},
    data: {isRead: true},
  });
  if (!updated.count) return NextResponse.json({error: 'Notification not found.'}, {status: 404});
  return NextResponse.json({success: true});
}
