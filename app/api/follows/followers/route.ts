import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const url = new URL(request.url);
  const targetUserId = url.searchParams.get('userId')?.trim() || session.user.id;
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
  const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? 20)));
  const query = url.searchParams.get('q')?.trim();
  const [items, total] = await Promise.all([
    prisma.follow.findMany({
      where: {
        followingId: targetUserId,
        status: 'ACCEPTED',
        follower: {
          ...(query ? {OR: [{name: {contains: query, mode: 'insensitive'}}, {username: {contains: query, mode: 'insensitive'}}]} : {}),
        },
      },
      include: {
        follower: {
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
    prisma.follow.count({
      where: {
        followingId: targetUserId,
        status: 'ACCEPTED',
        follower: query ? {OR: [{name: {contains: query, mode: 'insensitive'}}, {username: {contains: query, mode: 'insensitive'}}]} : undefined,
      },
    }),
  ]);
  return NextResponse.json({items: items.map((item) => item.follower), page, pageSize, total});
}
