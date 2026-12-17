import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const requests = await prisma.follow.findMany({
    where: {followerId: session.user.id, status: 'PENDING'},
    select: {id: true, followingId: true, status: true},
  });
  return NextResponse.json({requests});
}
