import {NextResponse} from 'next/server';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

const createConversationSchema = z.object({
  participantIds: z.array(z.string().cuid()).min(1).max(20),
  title: z.string().trim().max(120).optional(),
});

const personSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
  isVerified: true,
  role: true,
} as const;

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const [records, contacts] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        participants: {some: {userId: session.user.id}},
      },
      orderBy: {updatedAt: 'desc'},
      include: {
        participants: {
          include: {
            user: {select: personSelect},
          },
        },
        messages: {
          orderBy: {createdAt: 'desc'},
          take: 50,
          include: {
            sender: {select: personSelect},
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        id: {not: session.user.id},
        status: 'ACTIVE',
        following: {
          some: {
            followingId: session.user.id,
            status: 'ACCEPTED',
          },
        },
      },
      orderBy: [{name: 'asc'}, {username: 'asc'}],
      take: 100,
      select: personSelect,
    }),
  ]);

  const conversationUserIds = records.flatMap((conversation) =>
    conversation.participants
      .map((participant) => participant.userId)
      .filter((userId) => userId !== session.user.id)
  );
  const acceptedFollowers = conversationUserIds.length
    ? await prisma.follow.findMany({
        where: {
          followingId: session.user.id,
          followerId: {in: conversationUserIds},
          status: 'ACCEPTED',
        },
        select: {followerId: true},
      })
    : [];
  const acceptedFollowerIds = new Set(
    acceptedFollowers.map((follow) => follow.followerId)
  );
  const eligibleRecords = records.filter((conversation) =>
    conversation.participants.every(
      (participant) =>
        participant.userId === session.user.id ||
        acceptedFollowerIds.has(participant.userId)
    )
  );

  const conversations = eligibleRecords.map((conversation) => {
    const messages = [...conversation.messages].reverse();
    const participant = conversation.participants.find(
      (item) => item.userId === session.user.id
    );
    const unreadCount = conversation.messages.filter(
      (message) =>
        message.senderId !== session.user.id &&
        (!participant?.lastReadAt || message.createdAt > participant.lastReadAt)
    ).length;
    const latestMessage = conversation.messages[0];

    return {
      id: conversation.id,
      title: conversation.title,
      isGroup: conversation.isGroup,
      updatedAt: conversation.updatedAt,
      unreadCount,
      lastMessagePreview: latestMessage?.body ?? '',
      lastMessageAt: latestMessage?.createdAt ?? conversation.createdAt,
      participants: conversation.participants.map((item) => item.user),
      messages: messages.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        body: message.body,
        createdAt: message.createdAt,
        sender: message.sender,
      })),
    };
  });

  return NextResponse.json({
    currentUserId: session.user.id,
    conversations,
    contacts,
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = createConversationSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid conversation details.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  const participantIds = [...new Set(result.data.participantIds)].filter(
    (id) => id !== session.user.id
  );
  if (participantIds.length !== result.data.participantIds.length) {
    return NextResponse.json(
      {error: 'Choose other participants for this conversation.'},
      {status: 400}
    );
  }

  const eligibleUsers = await prisma.user.findMany({
    where: {id: {in: participantIds}, status: 'ACTIVE'},
    select: {id: true},
  });
  if (eligibleUsers.length !== participantIds.length) {
    return NextResponse.json(
      {error: 'One or more selected users are unavailable.'},
      {status: 400}
    );
  }

  const acceptedFollowers = await prisma.follow.findMany({
    where: {
      followingId: session.user.id,
      followerId: {in: participantIds},
      status: 'ACCEPTED',
    },
    select: {followerId: true},
  });
  if (acceptedFollowers.length !== participantIds.length) {
    return NextResponse.json(
      {error: 'You can only message users who follow you.'},
      {status: 403}
    );
  }

  const isGroup = participantIds.length > 1 || Boolean(result.data.title?.trim());
  if (!isGroup) {
    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: participantIds.concat(session.user.id).map((userId) => ({
          participants: {some: {userId}},
        })),
      },
      include: {participants: true},
    });
    if (
      existing &&
      existing.participants.length === participantIds.length + 1
    ) {
      return NextResponse.json({conversationId: existing.id});
    }
  }

  const conversation = await prisma.conversation.create({
    data: {
      isGroup,
      title: isGroup ? result.data.title?.trim() || null : null,
      participants: {
        create: [session.user.id, ...participantIds].map((userId) => ({
          userId,
        })),
      },
    },
    select: {id: true},
  });

  return NextResponse.json(
    {conversationId: conversation.id},
    {status: 201}
  );
}
