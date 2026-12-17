import {NextResponse} from 'next/server';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {emitToUser} from '@/src/lib/realtime-server';

const actionSchema = z.object({action: z.enum(['accept', 'reject'])});

export async function POST(request: Request, context: {params: Promise<{requestId: string}>}) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const parsed = actionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({error: 'Invalid action.'}, {status: 400});
  const {requestId} = await context.params;
  const follow = await prisma.follow.findUnique({where: {id: requestId}});
  if (!follow || follow.followingId !== session.user.id) {
    return NextResponse.json({error: 'Follow request not found.'}, {status: 404});
  }
  if (follow.status !== 'PENDING') return NextResponse.json({error: 'Request already handled.'}, {status: 409});

  const actor = await prisma.user.findUnique({where: {id: session.user.id}, select: {name: true, username: true}});
  if (parsed.data.action === 'accept') {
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
      prisma.notification.updateMany({
        where: {relatedFollowId: follow.id},
        data: {isRead: true},
      }),
      prisma.notification.create({
        data: {
          recipientId: follow.followerId,
          actorId: session.user.id,
          senderId: session.user.id,
          relatedFollowId: follow.id,
          type: 'FOLLOW_ACCEPTED',
          title: `${actor?.name ?? actor?.username ?? 'A user'} accepted your follow request`,
          description: 'You can now follow and view their profile.',
          message: `${actor?.name ?? actor?.username ?? 'A user'} accepted your follow request.`,
          targetPath: `/profile/${session.user.id}`,
        },
      }),
    ]);
  } else {
    await prisma.$transaction([
      prisma.follow.update({where: {id: follow.id}, data: {status: 'REJECTED'}}),
      prisma.notification.updateMany({where: {relatedFollowId: follow.id}, data: {isRead: true}}),
      prisma.notification.create({
        data: {
          recipientId: follow.followerId,
          actorId: session.user.id,
          senderId: session.user.id,
          relatedFollowId: follow.id,
          type: 'FOLLOW_REJECTED',
          title: `${actor?.name ?? actor?.username ?? 'A user'} rejected your follow request`,
          description: 'You can send a new request later.',
          message: `${actor?.name ?? actor?.username ?? 'A user'} rejected your follow request.`,
          targetPath: `/profile/${session.user.id}`,
        },
      }),
    ]);
  }
  if (parsed.data.action === 'accept') {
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
  }
  return NextResponse.json({success: true, status: parsed.data.action === 'accept' ? 'ACCEPTED' : 'REJECTED'});
}
