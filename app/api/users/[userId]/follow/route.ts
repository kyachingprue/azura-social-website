import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

type RouteContext = {params: Promise<{userId: string}>};

async function getFollowTarget(context: RouteContext) {
  const {userId} = await context.params;
  const session = await auth();
  if (!session?.user) {
    return {response: NextResponse.json({error: 'Unauthorized.'}, {status: 401})};
  }
  if (userId === session.user.id) {
    return {response: NextResponse.json({error: 'You cannot follow yourself.'}, {status: 400})};
  }

  const target = await prisma.user.findUnique({
    where: {id: userId},
    select: {id: true},
  });
  if (!target) {
    return {response: NextResponse.json({error: 'User not found.'}, {status: 404})};
  }

  return {session, userId};
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const result = await getFollowTarget(context);
    if ('response' in result) return result.response;

    await prisma.follow.upsert({
      where: {
        followerId_followingId: {
          followerId: result.session.user.id,
          followingId: result.userId,
        },
      },
      create: {
        followerId: result.session.user.id,
        followingId: result.userId,
      },
      update: {},
    });

    return NextResponse.json({following: true});
  } catch (error) {
    console.error('Unable to follow user.', error);
    return NextResponse.json(
      {error: 'Unable to update follow status.'},
      {status: 500}
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const result = await getFollowTarget(context);
    if ('response' in result) return result.response;

    await prisma.follow.deleteMany({
      where: {
        followerId: result.session.user.id,
        followingId: result.userId,
      },
    });

    return NextResponse.json({following: false});
  } catch (error) {
    console.error('Unable to unfollow user.', error);
    return NextResponse.json(
      {error: 'Unable to update follow status.'},
      {status: 500}
    );
  }
}
