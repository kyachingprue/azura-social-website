import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const url = new URL(request.url);
  const targetUserId = url.searchParams.get('userId')?.trim() || session.user.id;
  const isCurrentUser = targetUserId === session.user.id;
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
  const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? 20)));
  const [accepted, pending, acceptedCount, pendingCount] = await Promise.all([
    prisma.follow.findMany({
      where: {followerId: targetUserId, status: 'ACCEPTED'},
      include: {
        following: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            bio: true,
            isVerified: true,
            role: true,
          },
        },
      },
      orderBy: {createdAt: 'desc'},
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.follow.findMany({
      where: isCurrentUser
        ? {followerId: session.user.id, status: 'PENDING'}
        : {id: ''},
      include: {
        following: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            bio: true,
            isVerified: true,
            role: true,
          },
        },
      },
      orderBy: {createdAt: 'desc'},
    }),
    prisma.follow.count({where: {followerId: targetUserId, status: 'ACCEPTED'}}),
    isCurrentUser
      ? prisma.follow.count({where: {followerId: session.user.id, status: 'PENDING'}})
      : Promise.resolve(0),
  ]);
  return NextResponse.json({
    accepted: accepted.map((item) => item.following),
    pending: pending.map((item) => ({id: item.id, user: item.following})),
    counts: {accepted: acceptedCount, pending: pendingCount},
  });
}
