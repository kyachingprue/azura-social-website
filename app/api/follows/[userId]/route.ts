import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {emitToUser} from '@/src/lib/realtime-server';

type Context = {params: Promise<{userId: string}>};

export async function POST(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {userId} = await context.params;
  if (userId === session.user.id) return NextResponse.json({error: 'You cannot follow yourself.'}, {status: 400});
  const target = await prisma.user.findUnique({where: {id: userId}, select: {id: true}});
  if (!target) return NextResponse.json({error: 'User not found.'}, {status: 404});

  const existing = await prisma.follow.findUnique({
    where: {followerId_followingId: {followerId: session.user.id, followingId: userId}},
  });
  if (existing?.status === 'ACCEPTED') return NextResponse.json({following: true, status: 'ACCEPTED'});
  if (existing?.status === 'PENDING') return NextResponse.json({following: false, status: 'PENDING', requestId: existing.id});

  const requester = await prisma.user.findUnique({where: {id: session.user.id}, select: {name: true, username: true}});
  const follow = existing
    ? await prisma.follow.update({where: {id: existing.id}, data: {status: 'PENDING'}})
    : await prisma.follow.create({data: {followerId: session.user.id, followingId: userId, status: 'PENDING'}});
  await prisma.notification.create({
    data: {
      recipientId: userId,
      actorId: session.user.id,
      senderId: session.user.id,
      relatedFollowId: follow.id,
      type: 'FOLLOW_REQUEST',
      title: `${requester?.name ?? requester?.username ?? 'A user'} wants to follow you`,
      description: 'Accept to add this account to your followers.',
      message: `${requester?.name ?? requester?.username ?? 'A user'} requested to follow you.`,
      targetPath: `/dashboard/follow-requests`,
    },
  });
  await emitToUser(userId, 'notification:new', {type: 'FOLLOW_REQUEST'});
  return NextResponse.json({following: false, status: 'PENDING', requestId: follow.id}, {status: 201});
}

export async function DELETE(_request: Request, context: Context) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {userId} = await context.params;
  const existing = await prisma.follow.findUnique({
    where: {followerId_followingId: {followerId: session.user.id, followingId: userId}},
  });
  await prisma.follow.deleteMany({
    where: {followerId: session.user.id, followingId: userId},
  });
  return NextResponse.json({
    following: false,
    status: existing?.status === 'ACCEPTED' ? 'UNFOLLOWED' : 'CANCELED',
  });
}
