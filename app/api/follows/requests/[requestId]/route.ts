import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function DELETE(_request: Request, context: {params: Promise<{requestId: string}>}) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  const {requestId} = await context.params;
  const follow = await prisma.follow.findUnique({where: {id: requestId}});
  if (!follow || follow.followerId !== session.user.id) return NextResponse.json({error: 'Request not found.'}, {status: 404});
  await prisma.follow.delete({where: {id: follow.id}});
  return NextResponse.json({success: true});
}
