import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const [unreadNotifications, messageCounts] = await Promise.all([
    prisma.notification.count({
      where: {recipientId: session.user.id, isRead: false},
    }),
    prisma.$queryRaw<Array<{unreadMessages: number}>>`
      SELECT COUNT(*)::int AS "unreadMessages"
      FROM "Message" AS message
      INNER JOIN "ConversationParticipant" AS participant
        ON participant."conversationId" = message."conversationId"
      WHERE participant."userId" = ${session.user.id}
        AND message."senderId" <> ${session.user.id}
        AND (
          participant."lastReadAt" IS NULL
          OR message."createdAt" > participant."lastReadAt"
        )
    `,
  ]);

  return NextResponse.json({
    unreadNotifications,
    unreadMessages: messageCounts[0]?.unreadMessages ?? 0,
  });
}
