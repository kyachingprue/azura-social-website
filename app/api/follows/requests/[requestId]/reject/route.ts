import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {emitToUser} from '@/src/lib/realtime-server';

export async function PATCH(_request: Request, context: {params: Promise<{requestId: string}>}) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {requestId} = await context.params;
  const follow = await prisma.follow.findUnique({where: {id: requestId}});
  if (!follow || follow.followingId !== session.user.id) return NextResponse.json({error: 'Request not found.'}, {status: 404});
  if (follow.status !== 'PENDING') return NextResponse.json({error: 'Request already handled.'}, {status: 409});
  await prisma.follow.update({where: {id: follow.id}, data: {status: 'REJECTED'}});
  const recipient = await prisma.user.findUnique({where: {id: session.user.id}, select: {name: true, username: true}});
  await prisma.notification.create({
    data: {
      recipientId: follow.followerId,
      actorId: session.user.id,
      senderId: session.user.id,
      relatedFollowId: follow.id,
      type: 'FOLLOW_REJECTED',
      title: `${recipient?.name ?? recipient?.username ?? 'A user'} rejected your follow request`,
      description: 'You can send a new request later.',
      message: `${recipient?.name ?? recipient?.username ?? 'A user'} rejected your follow request.`,
      targetPath: `/profile/${session.user.id}`,
    },
  });
  await emitToUser(follow.followerId, 'notification:new', {type: 'FOLLOW_REJECTED'});
  await emitToUser(follow.followingId, 'follow:changed', {requestId, status: 'REJECTED'});
  return NextResponse.json({success: true});
}
