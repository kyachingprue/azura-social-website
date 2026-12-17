import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

type RouteContext = {params: Promise<{userId: string}>};

async function getFollowTarget(context: RouteContext) {
  const {userId} = await context.params;
  const session = await auth();
  if (!session?.user) return {response: NextResponse.json({error: 'Unauthorized.'}, {status: 401})};
  if (userId === session.user.id) return {response: NextResponse.json({error: 'You cannot follow yourself.'}, {status: 400})};
  if (!await prisma.user.findUnique({where: {id: userId}, select: {id: true}})) {
    return {response: NextResponse.json({error: 'User not found.'}, {status: 404})};
  }
  return {session, userId};
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const result = await getFollowTarget(context);
    if ('response' in result) return result.response;

    const existing = await prisma.follow.findUnique({
      where: {followerId_followingId: {followerId: result.session.user.id!, followingId: result.userId}},
    });
    if (existing?.status === 'ACCEPTED') return NextResponse.json({following: true, status: 'ACCEPTED'});
    if (existing?.status === 'PENDING') return NextResponse.json({following: false, status: 'PENDING', requestId: existing.id});

    const requester = await prisma.user.findUnique({
      where: {id: result.session.user.id!},
      select: {name: true, username: true},
    });
    const follow = existing
      ? await prisma.follow.update({
          where: {id: existing.id},
          data: {status: 'PENDING'},
        })
      : await prisma.follow.create({
          data: {followerId: result.session.user.id!, followingId: result.userId, status: 'PENDING'},
        });
    await prisma.notification.create({
      data: {
        recipientId: result.userId,
        actorId: result.session.user.id!,
        senderId: result.session.user.id!,
        relatedFollowId: follow.id,
        type: 'FOLLOW_REQUEST',
        title: `${requester?.name ?? requester?.username ?? 'A user'} wants to follow you`,
        description: 'Accept to add this account to your followers.',
        message: `${requester?.name ?? requester?.username ?? 'A user'} requested to follow you.`,
        targetPath: `/profile/${result.session.user.id}`,
      },
    });
    return NextResponse.json({following: false, status: 'PENDING', requestId: follow.id});
  } catch (error) {
    console.error('Unable to create follow request.', error);
    return NextResponse.json({error: 'Unable to update follow status.'}, {status: 500});
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const result = await getFollowTarget(context);
    if ('response' in result) return result.response;
    const deleted = await prisma.follow.deleteMany({
      where: {followerId: result.session.user.id!, followingId: result.userId},
    });
    return NextResponse.json({following: false, status: deleted.count > 0 ? 'CANCELED' : 'CANCELED'});
  } catch (error) {
    console.error('Unable to unfollow user.', error);
    return NextResponse.json({error: 'Unable to update follow status.'}, {status: 500});
  }
}
