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
  await prisma.$transaction([
    prisma.follow.update({where: {id: follow.id}, data: {status: 'ACCEPTED'}}),
    prisma.follow.upsert({
      where: {
        followerId_followingId: {
          followerId: follow.followingId,
          followingId: follow.followerId,
        },
      },
      create: {
        followerId: follow.followingId,
        followingId: follow.followerId,
        status: 'ACCEPTED',
      },
      update: {status: 'ACCEPTED'},
    }),
    prisma.notification.updateMany({where: {relatedFollowId: follow.id}, data: {isRead: true}}),
  ]);
  const recipient = await prisma.user.findUnique({where: {id: session.user.id}, select: {name: true, username: true}});
  await prisma.notification.create({
    data: {
      recipientId: follow.followerId,
      actorId: session.user.id,
      senderId: session.user.id,
      relatedFollowId: follow.id,
      type: 'FOLLOW_ACCEPTED',
      title: `${recipient?.name ?? recipient?.username ?? 'A user'} accepted your follow request`,
      description: 'The follow request was accepted.',
      message: `${recipient?.name ?? recipient?.username ?? 'A user'} accepted your follow request.`,
      targetPath: `/profile/${session.user.id}`,
    },
  });
  await emitToUser(follow.followerId, 'notification:new', {type: 'FOLLOW_ACCEPTED'});
  await Promise.all([
    emitToUser(follow.followerId, 'follow:changed', {
      requestId,
      status: 'ACCEPTED',
      targetUserId: follow.followingId,
    }),
    emitToUser(follow.followingId, 'follow:changed', {
      requestId,
      status: 'ACCEPTED',
      targetUserId: follow.followerId,
    }),
  ]);
  return NextResponse.json({success: true});
}
