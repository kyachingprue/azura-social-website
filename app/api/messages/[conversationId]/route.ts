import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function PATCH(
  _request: Request,
  {params}: {params: Promise<{conversationId: string}>}
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const {conversationId} = await params;
  const result = await prisma.conversationParticipant.updateMany({
    where: {conversationId, userId: session.user.id},
    data: {lastReadAt: new Date()},
  });
  if (result.count === 0) {
    return NextResponse.json({error: 'Conversation not found.'}, {status: 404});
  }

  return NextResponse.json({success: true});
}
