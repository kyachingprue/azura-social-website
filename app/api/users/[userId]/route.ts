import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

type RouteContext = {params: Promise<{userId: string}>};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const {userId} = await context.params;
  const user = await prisma.user.findFirst({
    where: {
      status: 'ACTIVE',
      OR: [{id: userId}, {username: userId}],
    },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      coverImage: true,
      role: true,
      status: true,
      bio: true,
      location: true,
      website: true,
      isVerified: true,
      isPrivate: true,
      createdAt: true,
      _count: {
        select: {
          followers: {where: {status: 'ACCEPTED'}},
          following: {where: {status: 'ACCEPTED'}},
          posts: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({error: 'User not found.'}, {status: 404});
  }

  return NextResponse.json({user});
}
