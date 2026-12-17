import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const requests = await prisma.follow.findMany({
    where: {followingId: session.user.id, status: 'PENDING'},
    include: {follower: {select: {id: true, name: true, username: true, image: true, bio: true}}},
    orderBy: {createdAt: 'desc'},
  });
  return NextResponse.json({requests: requests.map((request) => ({...request, user: request.follower}))});
}
