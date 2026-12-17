import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function DELETE(_request: Request, context: {params: Promise<{userId: string}>}) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {userId} = await context.params;
  await prisma.follow.deleteMany({
    where: {followerId: userId, followingId: session.user.id},
  });
  return NextResponse.json({success: true});
}
